import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { LectureViewer } from '@/components/forum2026/LectureViewer'
import { FORUM_INFO } from '@/lib/forum2026'
import { LECTURE_INFO, lectureFileUrl } from '@/lib/forumLecture'

export const metadata: Metadata = {
  title: `${FORUM_INFO.title} 특강 자료`,
  description: `${LECTURE_INFO.title} — ${LECTURE_INFO.speaker}`,
  // 회원 전용 자료이므로 검색에 노출하지 않는다
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function ForumLecturePage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login?callbackUrl=/forum2026/lecture')
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-5">
        <Link href="/forum2026" className="text-sm text-[#1B3A6B] hover:text-[#C8922A]">
          ← {FORUM_INFO.title}
        </Link>

        <header>
          <p className="text-sm font-semibold text-[#C8922A]">{FORUM_INFO.title} 특강 자료 · 회원 전용</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1B3A6B] break-keep">{LECTURE_INFO.title}</h1>
          <p className="mt-1 text-sm text-gray-600 break-keep">{LECTURE_INFO.subtitle}</p>
          <p className="mt-1 text-sm text-gray-500">{LECTURE_INFO.speaker}</p>
        </header>

        <LectureViewer />

        <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-base font-bold text-[#1B3A6B]">자료 내려받기</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={lectureFileUrl('lecture.pdf')}
              className="px-4 py-2 rounded-lg bg-[#C8922A] text-white text-sm font-semibold hover:bg-[#b07f22]"
            >
              PDF 다운로드
            </a>
            <a
              href={lectureFileUrl('lecture.pptx')}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-[#1B3A6B] hover:bg-blue-50"
            >
              PPT 다운로드
            </a>
          </div>
          <p className="mt-3 text-xs text-gray-500 break-keep">
            발표자의 자료입니다. 허락 없이 외부에 공유하거나 재배포하지 말아 주세요.
          </p>
        </section>
      </div>
    </div>
  )
}
