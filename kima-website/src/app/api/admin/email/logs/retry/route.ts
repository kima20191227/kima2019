import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { hasAdminMenu } from '@/lib/adminAccess'
import { prisma } from '@/lib/prisma'
import { sendEmail } from '@/lib/email'
import { z } from 'zod/v4'

export const maxDuration = 60

// html: 본문이 저장되지 않은 이전 발송 건일 때만 직접 입력
const bodySchema = z.object({ logId: z.string().min(1), html: z.string().min(1).optional() })

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function personalizeHtml(html: string, name: string | null): string {
  return html.replace(/\{\{이름\}\}/g, escapeHtml(name ?? '회원'))
}

// POST /api/admin/email/logs/retry — 해당 발송 건의 실패 수신자에게만 재발송
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!(await hasAdminMenu(session, 'email'))) {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
    }

    const parsed = bodySchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json({ error: '입력값이 올바르지 않습니다.' }, { status: 400 })
    }

    const log = await prisma.emailLog.findUnique({
      where: { id: parsed.data.logId },
      select: { id: true, subject: true, html: true },
    })
    if (!log) {
      return NextResponse.json({ error: '이력을 찾을 수 없습니다.' }, { status: 404 })
    }
    const html = log.html ?? parsed.data.html
    if (!html) {
      return NextResponse.json(
        { error: '본문이 저장되지 않은 이전 발송 건입니다. 메일 내용을 입력해 주세요.' },
        { status: 400 },
      )
    }

    const failedRows = await prisma.emailLogRecipient.findMany({
      where: { logId: log.id, status: 'FAILED' },
    })
    if (failedRows.length === 0) {
      return NextResponse.json({ ok: true, total: 0, sent: 0, failed: 0 })
    }

    if (!log.html) {
      await prisma.emailLog.update({ where: { id: log.id }, data: { html } })
    }

    // Gmail 일시 차단(421 4.3.0)을 피하기 위해 소량씩 + 간격을 두고 발송
    const BATCH_SIZE = 5
    const BATCH_DELAY_MS = 1000
    let sent = 0
    let failed = 0

    for (let i = 0; i < failedRows.length; i += BATCH_SIZE) {
      const batch = failedRows.slice(i, i + BATCH_SIZE)
      const results = await Promise.allSettled(
        batch.map((r) => sendEmail(r.email, log.subject, personalizeHtml(html, r.name))),
      )
      await Promise.all(
        results.map((res, idx) => {
          const row = batch[idx]
          if (res.status === 'fulfilled') {
            sent++
            return prisma.emailLogRecipient.update({
              where: { id: row.id },
              data: { status: 'SUCCESS', errorMsg: null },
            })
          }
          failed++
          const msg = res.reason instanceof Error ? res.reason.message : String(res.reason ?? '알 수 없는 오류')
          return prisma.emailLogRecipient.update({
            where: { id: row.id },
            data: { errorMsg: msg.slice(0, 500) },
          })
        }),
      )
      if (i + BATCH_SIZE < failedRows.length) {
        await new Promise((r) => setTimeout(r, BATCH_DELAY_MS))
      }
    }

    // 이력 카운트를 수신자 테이블 기준으로 재계산
    const [sentCount, failedCount] = await Promise.all([
      prisma.emailLogRecipient.count({ where: { logId: log.id, status: 'SUCCESS' } }),
      prisma.emailLogRecipient.count({ where: { logId: log.id, status: 'FAILED' } }),
    ])
    await prisma.emailLog.update({ where: { id: log.id }, data: { sentCount, failedCount } })

    return NextResponse.json({ ok: true, total: failedRows.length, sent, failed, sentCount, failedCount })
  } catch (err) {
    console.error('[email/logs/retry]', err)
    return NextResponse.json({ error: '재발송 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
