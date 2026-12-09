import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { LECTURE_BUCKET, LECTURE_FILE_NAME_PATTERN, LECTURE_DOWNLOAD_NAMES } from '@/lib/forumLecture'

// 로그인 회원 전용: 비공개 버킷의 슬라이드·자료를 60초짜리 서명 주소로 넘겨준다.
// (public/ 에 두면 주소만 알면 누구나 열리므로 쓰지 않는다)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const { name } = await params
    if (!LECTURE_FILE_NAME_PATTERN.test(name)) {
      return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 })
    }

    const downloadName = LECTURE_DOWNLOAD_NAMES[name]
    const supabase = createAdminClient()
    const { data, error } = await supabase.storage
      .from(LECTURE_BUCKET)
      .createSignedUrl(name, 60, downloadName ? { download: downloadName } : undefined)

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: '파일을 찾을 수 없습니다.' }, { status: 404 })
    }

    return NextResponse.redirect(data.signedUrl, {
      status: 302,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch {
    return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 })
  }
}
