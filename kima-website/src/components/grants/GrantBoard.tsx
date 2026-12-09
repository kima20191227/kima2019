'use client'

import { useEffect, useMemo, useState } from 'react'
import { daysLeft, effectiveStatus, formatKoreanDate, todayKst, type Grant, type GrantStatus } from '@/lib/grants'

type Filter = 'all' | GrantStatus

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'open', label: '신청가능' },
  { key: 'upcoming', label: '예정' },
  { key: 'closed', label: '마감' },
]

const BADGE: Record<GrantStatus, { label: string; cls: string }> = {
  open: { label: '신청가능', cls: 'bg-green-50 text-green-700 border-green-200' },
  upcoming: { label: '예정', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  closed: { label: '마감', cls: 'bg-gray-100 text-gray-500 border-gray-200' },
}

const ORDER: Record<GrantStatus, number> = { open: 0, upcoming: 1, closed: 2 }

function ddayLabel(left: number | null): string | null {
  if (left === null) return null
  if (left === 0) return 'D-Day'
  return left > 0 ? `D-${left}` : `마감 ${-left}일 지남`
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 text-sm">
      <dt className="w-16 shrink-0 text-gray-400">{label}</dt>
      <dd className="text-gray-700 min-w-0 break-words">{children}</dd>
    </div>
  )
}

export function GrantBoard({ grants, initialToday }: { grants: Grant[]; initialToday: string }) {
  const [today, setToday] = useState(initialToday)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  // 서버가 캐시한 날짜가 아닌 방문 시점의 날짜로 상태를 다시 계산
  useEffect(() => { setToday(todayKst()) }, [])

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return grants
      .map((g) => ({ g, status: effectiveStatus(g, today) }))
      .filter(({ g, status }) =>
        (filter === 'all' || status === filter) &&
        (!q || g.title.toLowerCase().includes(q) || g.organizer.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        if (a.status !== b.status) return ORDER[a.status] - ORDER[b.status]
        const da = a.g.deadline ?? '9999-12-31'
        const db = b.g.deadline ?? '9999-12-31'
        if (a.status === 'closed') return db.localeCompare(da) // 최근 마감 먼저
        return da.localeCompare(db) // 마감 임박 순
      })
  }, [grants, today, filter, query])

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: grants.length, open: 0, upcoming: 0, closed: 0 }
    for (const g of grants) c[effectiveStatus(g, today)]++
    return c
  }, [grants, today])

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between mb-6">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="상태 필터">
          {FILTERS.filter((f) => f.key === 'all' || counts[f.key] > 0).map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                filter === f.key
                  ? 'bg-[#1B3A6B] text-white border-[#1B3A6B]'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-[#1B3A6B]'
              }`}
            >
              {f.label} <span className="opacity-70">{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="기관명·사업명 검색"
          aria-label="기관명·사업명 검색"
          className="w-full sm:w-64 px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#1B3A6B]"
        />
      </div>

      {items.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-3">📭</p>
          <p>조건에 맞는 공모사업이 없습니다.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map(({ g, status }) => {
            const left = daysLeft(g.deadline, today)
            const dday = status === 'open' ? ddayLabel(left) : null
            const urgent = status === 'open' && left !== null && left <= 3
            return (
              <li
                key={g.id}
                className={`bg-white rounded-xl border border-gray-100 shadow-sm p-5 ${status === 'closed' ? 'opacity-60' : ''}`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${BADGE[status].cls}`}>
                    {BADGE[status].label}
                  </span>
                  {dday && (
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${urgent ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-[#1B3A6B]'}`}>
                      {dday}
                    </span>
                  )}
                </div>
                <h2 className="text-base sm:text-lg font-bold text-gray-900 leading-snug">{g.title}</h2>
                <p className="text-sm text-gray-500 mt-1">{g.organizer}</p>

                {g.warning && (
                  <p className="mt-3 text-sm font-semibold text-red-600 bg-red-50 rounded-lg px-3 py-2">⚠ {g.warning}</p>
                )}
                {status === 'upcoming' && (
                  <p className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    공식 공고 전 예상 일정입니다
                  </p>
                )}

                <dl className="mt-4 space-y-1.5">
                  {status === 'upcoming' ? (
                    g.expectedPeriod && <Row label="예상 시기">{g.expectedPeriod}</Row>
                  ) : (
                    <Row label="마감일">
                      {g.deadline ? formatKoreanDate(g.deadline) : null}
                      {g.deadlineNote && <span className="text-gray-500">{g.deadline ? ` (${g.deadlineNote})` : g.deadlineNote}</span>}
                    </Row>
                  )}
                  {g.eligibility && <Row label="신청자격">{g.eligibility}</Row>}
                  {g.scale && <Row label="지원규모">{g.scale}</Row>}
                  {g.applyMethod && <Row label="신청방법">{g.applyMethod}</Row>}
                  {g.contact && <Row label="문의처">{g.contact}</Row>}
                  {g.note && <Row label="비고">{g.note}</Row>}
                </dl>

                {g.link && (
                  <a
                    href={g.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-4 px-4 py-2 rounded-lg bg-[#1B3A6B] text-white text-sm font-medium hover:bg-[#15305a] transition-colors"
                  >
                    원문 보기 ↗
                  </a>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
