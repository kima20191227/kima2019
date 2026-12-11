import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { LECTURE_BUCKET, LECTURE_FILE_NAME_PATTERN, LECTURE_SLUG_PATTERN } from '@/lib/forumLecture'
import { getLecture } from '@/lib/forumLectureServer'

// 로그인 회원 전용: 비공개 버킷의 슬라이드·자료를 60초짜리 서명 주소로 넘겨준다.
// (영상은 재생 중 다시 읽을 수 있도록 1시간)
// (public/ 에 두면 주소만 알면 누구나 열리므로 쓰지 않는다)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; name: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const { slug, name } = await params
    if (!LECTURE_SLUG_PATTERN.test(slug) || !LECTURE_FILE_NAME_PATTERN.test(name)) {
      return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 })
    }

    // 다운로드 파일은 저장될 이름을 meta 의 downloadName(없으면 title)으로 정한다
    let downloadAs: string | undefined
    if (name.startsWith('lecture.')) {
      const lecture = await getLecture(slug)
      if (!lecture) return NextResponse.json({ error: '파일을 찾을 수 없습니다.' }, { status: 404 })
      downloadAs = `${lecture.downloadName ?? lecture.title}.${name.split('.')[1]}`
    }

    const { data, error } = await createAdminClient()
      .storage.from(LECTURE_BUCKET)
      .createSignedUrl(`${slug}/${name}`, name === 'video.mp4' ? 3600 : 60, downloadAs ? { download: downloadAs } : undefined)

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
