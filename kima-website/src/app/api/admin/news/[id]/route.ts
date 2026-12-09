import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { hasAdminMenu } from '@/lib/adminAccess'
import { prisma } from '@/lib/prisma'
import { z } from 'zod/v4'
import { revalidateHome } from '@/lib/revalidatePublic'

const patchSchema = z.object({
  isVisible: z.boolean(),
})

type Ctx = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Ctx) {
  const session = await auth()
  if (!(await hasAdminMenu(session, 'news'))) {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
  }
  const { id } = await params
  const body = await request.json()
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: '입력값이 올바르지 않습니다.' }, { status: 400 })
  }
  try {
    const news = await prisma.news.update({ where: { id }, data: { isVisible: parsed.data.isVisible } })
    revalidateHome()
    return NextResponse.json({ news })
  } catch {
    return NextResponse.json({ error: '뉴스 상태 변경 중 오류가 발생했습니다.' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const session = await auth()
  if (!(await hasAdminMenu(session, 'news'))) {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
  }
  const { id } = await params
  try {
    await prisma.news.delete({ where: { id } })
    revalidateHome()
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: '뉴스 삭제 중 오류가 발생했습니다.' }, { status: 500 })
  }
}
