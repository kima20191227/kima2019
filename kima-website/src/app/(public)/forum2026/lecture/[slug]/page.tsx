import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { LectureViewer } from '@/components/forum2026/LectureViewer'
import { FORUM_INFO } from '@/lib/forum2026'
import { lectureFileUrl, lecturePageUrl } from '@/lib/forumLecture'
import { getLecture } from '@/lib/forumLectureServer'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const lecture = await getLecture(slug)
  return {
    title: lecture ? `${lecture.title} — ${FORUM_INFO.title} 자료` : `${FORUM_INFO.title} 자료`,
    // 회원 전용 자료이므로 검색에 노출하지 않는다
    robots: { index: false, follow: false },
  }
}

export default async function ForumLecturePage({ params }: Props) {
  const { slug } = await params
  const session = await auth()
  if (!session?.user) {
    redirect(`/auth/login?callbackUrl=${encodeURIComponent(lecturePageUrl(slug))}`)
  }

  const lecture = await getLecture(slug)
  if (!lecture) notFound()

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-5">
        <Link href="/forum2026/lecture" className="text-sm text-[#1B3A6B] hover:text-[#C8922A]">
          ← {FORUM_INFO.title} 자료 목록
        </Link>

        <header>
          <p className="text-sm font-semibold text-[#C8922A]">{FORUM_INFO.title} 자료 · 회원 전용</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1B3A6B] break-keep">{lecture.title}</h1>
          {lecture.subtitle && <p className="mt-1 text-sm text-gray-600 break-keep">{lecture.subtitle}</p>}
          {lecture.speaker && <p className="mt-1 text-sm text-gray-500">{lecture.speaker}</p>}
        </header>

        <LectureViewer slug={lecture.slug} slideCount={lecture.slideCount} />

        {lecture.downloads.length > 0 && (
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h2 className="text-base font-bold text-[#1B3A6B]">자료 내려받기</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {lecture.downloads.includes('pdf') && (
                <a
                  href={lectureFileUrl(lecture.slug, 'lecture.pdf')}
                  className="px-4 py-2 rounded-lg bg-[#C8922A] text-white text-sm font-semibold hover:bg-[#b07f22]"
                >
                  PDF 다운로드
                </a>
              )}
              {lecture.downloads.includes('pptx') && (
                <a
                  href={lectureFileUrl(lecture.slug, 'lecture.pptx')}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-[#1B3A6B] hover:bg-blue-50"
                >
                  PPT 다운로드
                </a>
              )}
            </div>
            <p className="mt-3 text-xs text-gray-500 break-keep">
              발표자의 자료입니다. 허락 없이 외부에 공유하거나 재배포하지 말아 주세요.
            </p>
          </section>
        )}
      </div>
    </div>
  )
}
