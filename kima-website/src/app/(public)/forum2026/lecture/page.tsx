import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { FORUM_INFO } from '@/lib/forum2026'
import { lectureFileUrl, lecturePageUrl, lectureThumbName, type Lecture } from '@/lib/forumLecture'
import { FORUM_DAYS, FORUM_SESSIONS } from '@/lib/forumSchedule'
import { listLectures } from '@/lib/forumLectureServer'

export const metadata: Metadata = {
  title: `${FORUM_INFO.title} 자료실`,
  description: `${FORUM_INFO.title} 특강·발표 자료 (회원 전용)`,
  // 회원 전용 자료이므로 검색에 노출하지 않는다
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

type Group = { key: string; time?: string; title: string; note?: string; lectures: Lecture[] }
type DayBlock = { key: string; title: string; sub?: string; groups: Group[] }

// 자료를 일정표(일자 → 세션) 순서로 묶는다. 일정이 없는 자료는 맨 뒤 '기타 자료'.
function groupBySchedule(lectures: Lecture[]): DayBlock[] {
  const byOrder = (a: Lecture, b: Lecture) => (a.order ?? 0) - (b.order ?? 0)
  const blocks: DayBlock[] = FORUM_DAYS.map((d) => ({
    key: `day${d.day}`,
    title: `${d.short} · ${d.label}`,
    groups: FORUM_SESSIONS.filter((s) => s.day === d.day)
      .map((s) => ({
        key: s.id,
        time: s.time,
        title: s.title,
        note: s.note,
        lectures: lectures.filter((l) => l.day === d.day && l.session === s.id).sort(byOrder),
      }))
      .filter((g) => g.lectures.length > 0),
  })).filter((b) => b.groups.length > 0)

  const placed = new Set(blocks.flatMap((b) => b.groups.flatMap((g) => g.lectures.map((l) => l.slug))))
  const rest = lectures.filter((l) => !placed.has(l.slug))
  if (rest.length > 0) blocks.push({ key: 'etc', title: '기타 자료', groups: [{ key: 'etc', title: '기타', lectures: rest }] })
  return blocks
}

export default async function ForumLectureListPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login?callbackUrl=/forum2026/lecture')
  }

  const lectures = await listLectures()
  const days = groupBySchedule(lectures)

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Link href="/forum2026" className="text-sm text-[#1B3A6B] hover:text-[#C8922A]">
          ← {FORUM_INFO.title}
        </Link>

        <header>
          <p className="text-sm font-semibold text-[#C8922A]">{FORUM_INFO.title} · 회원 전용</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1B3A6B]">특강·발표 자료</h1>
          <p className="mt-1 text-sm text-gray-600 break-keep">
            포럼에서 발표된 자료와 영상을 일정 순서대로 보고 내려받을 수 있습니다.
          </p>
        </header>

        {lectures.length === 0 ? (
          <p className="rounded-xl bg-white border border-gray-100 p-8 text-center text-sm text-gray-500">
            아직 등록된 자료가 없습니다.
          </p>
        ) : (
          <>
            <nav aria-label="일자 이동" className="flex gap-2 overflow-x-auto">
              {days.map((d) => (
                <a
                  key={d.key}
                  href={`#${d.key}`}
                  className="flex-shrink-0 px-3 py-1.5 rounded-full border border-gray-200 bg-white text-sm font-medium text-[#1B3A6B] hover:bg-blue-50"
                >
                  {d.title}
                </a>
              ))}
            </nav>

            {days.map((d) => (
              <section key={d.key} id={d.key} className="scroll-mt-4 space-y-5">
                <h2 className="border-b-2 border-[#C8922A] pb-1 text-xl font-bold text-[#1B3A6B]">
                  {d.title}
                  {d.sub && <span className="ml-2 text-sm font-medium text-gray-500">{d.sub}</span>}
                </h2>
                {d.groups.map((g) => (
                  <div key={g.key} className="space-y-3">
                    <div>
                      <h3 className="text-base font-bold text-[#1B3A6B] break-keep">
                        {g.time && <span className="mr-2 text-sm font-semibold text-[#C8922A]">{g.time}</span>}
                        {g.title}
                      </h3>
                      {g.note && <p className="text-xs text-gray-500 break-keep">{g.note}</p>}
                    </div>
                    <ul className="grid gap-4 sm:grid-cols-2">
                      {g.lectures.map((lecture) => (
                        <li key={lecture.slug} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                          <Link href={lecturePageUrl(lecture.slug)} className="block hover:bg-[#F8F9FA] transition-colors">
                            <div className="relative">
                              {/* eslint-disable-next-line @next/next/no-img-element -- 비공개 이미지(서명 주소로 이동)라 next/image 최적화를 쓰지 않는다 */}
                              <img
                                src={lectureFileUrl(lecture.slug, lectureThumbName(lecture))}
                                alt={`${lecture.title} 미리보기`}
                                loading="lazy"
                                className="w-full aspect-video object-cover border-b border-gray-100 bg-gray-100"
                              />
                              {lecture.hasVideo && (
                                <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
                                  ▶ 영상
                                </span>
                              )}
                            </div>
                            <div className="p-4">
                              <h4 className="font-bold text-[#1B3A6B] break-keep">{lecture.title}</h4>
                              {lecture.speaker && <p className="mt-1 text-sm text-gray-500 break-keep">{lecture.speaker}</p>}
                              <p className="mt-2 text-xs text-gray-400">
                                {[
                                  lecture.slideCount > 0 ? `${lecture.slideCount}쪽` : null,
                                  lecture.hasVideo ? (lecture.videoLabel ?? '영상') : null,
                                  lecture.downloads.length > 0
                                    ? `${lecture.downloads.map((x) => x.toUpperCase()).join('·')} 다운로드`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
