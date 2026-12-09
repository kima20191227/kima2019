import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { FORUM_INFO } from '@/lib/forum2026'
import { lectureFileUrl, lecturePageUrl, lectureSlideName } from '@/lib/forumLecture'
import { listLectures } from '@/lib/forumLectureServer'

export const metadata: Metadata = {
  title: `${FORUM_INFO.title} 자료실`,
  description: `${FORUM_INFO.title} 특강·발표 자료 (회원 전용)`,
  // 회원 전용 자료이므로 검색에 노출하지 않는다
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function ForumLectureListPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login?callbackUrl=/forum2026/lecture')
  }

  const lectures = await listLectures()

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-5">
        <Link href="/forum2026" className="text-sm text-[#1B3A6B] hover:text-[#C8922A]">
          ← {FORUM_INFO.title}
        </Link>

        <header>
          <p className="text-sm font-semibold text-[#C8922A]">{FORUM_INFO.title} · 회원 전용</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1B3A6B]">특강·발표 자료</h1>
          <p className="mt-1 text-sm text-gray-600 break-keep">
            포럼에서 발표된 자료를 온라인으로 보거나 내려받을 수 있습니다.
          </p>
        </header>

        {lectures.length === 0 ? (
          <p className="rounded-xl bg-white border border-gray-100 p-8 text-center text-sm text-gray-500">
            아직 등록된 자료가 없습니다.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {lectures.map((lecture) => (
              <li key={lecture.slug} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <Link href={lecturePageUrl(lecture.slug)} className="block hover:bg-[#F8F9FA] transition-colors">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 비공개 이미지(서명 주소로 이동)라 next/image 최적화를 쓰지 않는다 */}
                  <img
                    src={lectureFileUrl(lecture.slug, lectureSlideName(1))}
                    alt={`${lecture.title} 첫 장`}
                    loading="lazy"
                    className="w-full aspect-video object-cover border-b border-gray-100"
                  />
                  <div className="p-4">
                    <h2 className="font-bold text-[#1B3A6B] break-keep">{lecture.title}</h2>
                    {lecture.speaker && <p className="mt-1 text-sm text-gray-500">{lecture.speaker}</p>}
                    <p className="mt-2 text-xs text-gray-400">
                      {lecture.slideCount}쪽
                      {lecture.downloads.length > 0 && ` · ${lecture.downloads.map((d) => d.toUpperCase()).join('·')} 다운로드`}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
