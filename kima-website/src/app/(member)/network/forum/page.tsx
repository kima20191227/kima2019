import Link from 'next/link'
import Image from 'next/image'
import { getEventType } from '@/lib/eventTypes'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { hasAdminMenu } from '@/lib/adminAccess'
import { ARCHIVE_RECORDS } from '../archive/data'
import { ForumArchiveForm } from '@/components/admin/ForumArchiveForm'
import { FORUM_INFO, isForumRegistrationOpen } from '@/lib/forum2026'
import { getForumSurveyState } from '@/lib/forumSurvey'
import type { Metadata } from 'next'
import { convertDriveUrl, DRIVE_SIZE } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'KIMA 포럼 | KIMA',
  description: 'KIMA 이주민 선교 포럼을 소개합니다.',
}

type RecordItem = {
  id: string
  seq: string
  date: string
  title: string
  description: string
  location?: string | null
  theme?: string | null
  hasContent: boolean
  photo?: string | null
  isPublished: boolean
}

export default async function ForumPage() {
  const session = await auth()
  const canManage = await hasAdminMenu(session, 'forumArchives')

  // DB records — 임원/관리자는 비공개 포함 전체 조회
  const dbRecords = await prisma.forumArchive.findMany({
    where: { type: 'FORUM', ...(canManage ? {} : { isPublished: true }) },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, seq: true, date: true, title: true, description: true, location: true, theme: true,
      photos: true, videoUrls: true, isPublished: true,
      _count: { select: { schedules: true, materials: true } },
    },
  }).catch(() => [])

  const dbIds = new Set(dbRecords.map((r) => r.id))

  const fromDB: RecordItem[] = dbRecords.map((r) => ({
    id: r.id, seq: r.seq, date: r.date, title: r.title, description: r.description ?? '',
    location: r.location, theme: r.theme,
    hasContent: r._count.schedules > 0 || r._count.materials > 0 || r.photos.length > 0 || r.videoUrls.length > 0,
    photo: r.photos[0] ?? null,
    isPublished: r.isPublished,
  }))

  const fromStatic: RecordItem[] = ARCHIVE_RECORDS
    .filter((r) => r.type === 'FORUM' && !dbIds.has(r.id))
    .map((r) => ({
      id: r.id, seq: r.seq, date: r.date, title: r.title, description: r.description,
      location: r.location, theme: r.theme,
      hasContent: !!(r.scheduleItems?.length || r.materials?.length || r.photos?.length || r.videoUrl),
      photo: r.photos?.[0] ?? null,
      isPublished: true,
    }))

  const records = [...fromDB, ...fromStatic]
  const typeInfo = getEventType('FORUM')

  const registrationOpen = isForumRegistrationOpen()
  const surveyState = getForumSurveyState()
  const BADGE_ON = 'bg-green-50 text-green-700'
  const BADGE_OFF = 'bg-gray-100 text-gray-500'
  const menuItems: { icon: string; label: string; href: string; badge?: { text: string; tone: string } }[] = [
    { icon: '📋', label: '행사 안내', href: '/forum2026#info' },
    { icon: '🚌', label: '오시는 길', href: '/forum2026#directions' },
    { icon: '🎬', label: '홍보영상', href: '/forum2026#video' },
    {
      icon: '✍️', label: '참가 신청서', href: '/forum2026#form',
      badge: registrationOpen ? { text: '접수 중', tone: BADGE_ON } : { text: '마감', tone: BADGE_OFF },
    },
    { icon: '💳', label: '입금 안내', href: '/forum2026#payment' },
    { icon: '🤝', label: '후원 (미션펀드)', href: '/forum2026#missionfund' },
    {
      icon: '📝', label: '피드백 설문', href: '/forum2026/survey',
      badge:
        surveyState === 'open' ? { text: '참여 가능', tone: BADGE_ON }
        : surveyState === 'before' ? { text: '오픈 예정', tone: BADGE_OFF }
        : { text: '마감', tone: BADGE_OFF },
    },
    { icon: '📖', label: '포럼 책자', href: '/forum2026/book' },
    // 로그인 회원 전용 (비로그인은 로그인 화면으로 이동). 마지막 항목은 한 줄 전체로 표시한다
    { icon: '🎓', label: '특강·발표 자료', href: '/forum2026/lecture', badge: { text: '회원 전용', tone: BADGE_OFF } },
  ]

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="bg-[#1B3A6B] text-white py-14 px-4">
        <div className="max-w-4xl mx-auto">
          <p className="text-[#C8922A] text-sm font-semibold tracking-widest uppercase mb-2">Forum</p>
          <h1 className="text-3xl font-bold">KIMA 포럼</h1>
          <p className="mt-3 text-blue-200">
            이주민 사역 전문가들이 함께 모이는 연합 포럼
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">

        {/* 2026 포럼 메뉴 */}
        <section aria-labelledby="forum2026-menu" className="bg-white rounded-xl border border-[#C8922A]/40 shadow-sm overflow-hidden">
          <div className="bg-[#1B3A6B] text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-[#C8922A] text-xs font-semibold tracking-widest uppercase mb-1">
                {FORUM_INFO.subtitle}
              </p>
              <h2 id="forum2026-menu" className="text-xl sm:text-2xl font-bold">{FORUM_INFO.title}</h2>
              <p className="mt-1 text-sm text-blue-200">
                {FORUM_INFO.dateText} · {FORUM_INFO.venueName}
              </p>
            </div>
            <Link
              href="/forum2026"
              className="shrink-0 inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#C8922A] text-white text-sm font-semibold hover:bg-[#b07f22] transition-colors"
            >
              포럼 안내 페이지
            </Link>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-gray-100">
            {menuItems.map((item) => (
              <li key={item.label} className="bg-white last:col-span-2 sm:last:col-span-4">
                <a
                  href={item.href}
                  className="flex h-full flex-col items-center justify-center gap-1 px-3 py-5 text-center hover:bg-[#F8F9FA] transition-colors"
                >
                  <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                  <span className="text-sm font-semibold text-[#1B3A6B]">{item.label}</span>
                  {item.badge && (
                    <span className={`mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${item.badge.tone}`}>
                      {item.badge.text}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* 안내 */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 space-y-4 text-gray-700 leading-relaxed">
          <h2 className="text-xl font-bold text-[#1B3A6B]">KIMA 포럼이란?</h2>
          <p>
            KIMA 포럼은 연 1회 개최되는 대규모 이주민 선교 연합 집회입니다.
            이주민 사역 전문가 초청 강의, 지역별 사역 발표, 워크숍 등
            깊이 있는 배움과 교제의 시간으로 구성됩니다.
          </p>
          <p>
            전국의 이주민 사역자들이 한자리에 모여 현장의 경험을 나누고,
            하나님의 선교를 함께 점검하는 소중한 자리입니다.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
            {[
              { icon: '🏛', title: '연 1회 개최', desc: '매년 12월 정기 포럼' },
              { icon: '🎤', title: '전문가 강의', desc: '이주민 사역 전문가 초청' },
              { icon: '🤝', title: '연합 교제', desc: '전국 사역자 네트워킹' },
            ].map((item) => (
              <div key={item.title} className="bg-[#F8F9FA] rounded-xl p-5 text-center">
                <span className="text-3xl">{item.icon}</span>
                <p className="font-semibold text-gray-800 mt-2">{item.title}</p>
                <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="pt-2">
            <Link
              href="/network/schedule"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B3A6B] text-white text-sm font-semibold rounded-lg hover:bg-[#142d54] transition-colors"
            >
              📅 KIMA 행사 일정
            </Link>
          </div>
        </section>

        {/* 역대 포럼 목록 */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#1B3A6B]">역대 포럼 기록</h2>
            {canManage && (
              <ForumArchiveForm
                mode="create"
                defaultType="FORUM"
                triggerLabel="포럼 자료 등록"
              />
            )}
          </div>
          {records.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 p-8 text-center text-sm text-gray-400">
              등록된 기록이 없습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => (
                <Link
                  key={record.id}
                  href={`/network/archive/${record.id}`}
                  className="flex items-stretch gap-0 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-[#C8922A] transition-all group overflow-hidden"
                >
                  {/* 썸네일 */}
                  {record.photo ? (
                    <div className="w-28 sm:w-36 shrink-0 relative overflow-hidden">
                      <Image
                        src={convertDriveUrl(record.photo, DRIVE_SIZE.small)}
                        alt={record.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-28 sm:w-36 shrink-0 bg-[#1B3A6B]/5 flex items-center justify-center">
                      <span className="text-3xl opacity-30">🏛</span>
                    </div>
                  )}

                  {/* 텍스트 */}
                  <div className="flex flex-1 items-start gap-3 p-4 min-w-0">
                    <div className="shrink-0 pt-0.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${typeInfo.color}`}>
                        {typeInfo.label}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs text-[#C8922A] font-bold">{record.seq}</span>
                        <span className="text-xs text-gray-400">{record.date}</span>
                        {record.location && (
                          <span className="text-xs text-gray-400">📍 {record.location}</span>
                        )}
                        {record.hasContent && (
                          <span className="text-xs bg-green-50 text-green-600 px-1.5 py-0.5 rounded">자료 있음</span>
                        )}
                        {canManage && !record.isPublished && (
                          <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded border border-gray-200">비공개</span>
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-800 text-sm group-hover:text-[#1B3A6B] transition-colors">
                        {record.title}
                      </h3>
                      {record.theme && (
                        <p className="text-xs text-[#1B3A6B]/70 mt-0.5 font-medium">{record.theme}</p>
                      )}
                      {!record.theme && record.description && (
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{record.description}</p>
                      )}
                    </div>
                    <div className="shrink-0 self-center text-gray-300 group-hover:text-[#C8922A] transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}
