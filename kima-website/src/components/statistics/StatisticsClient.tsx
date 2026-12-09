'use client'

import { useMemo, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  RESIDENT_PREV_TOTAL, SIDO_SHORT, fmt, foreignStudents, monthLabel, pct, regionKey, residentData, stayData,
  studentData, toCsv, type ResidentRow,
} from '@/lib/stats'

type OrgCounts = { sido: Record<string, number>; sigungu: Record<string, number>; located: number; total: number }

const NAVY = '#1B3A6B'
const GOLD = '#C8922A'
const TEAL = '#2A8C82'
const GRAY = '#9AA5B1'

const TABS = [
  { key: 'stay', label: '체류·출입국', sub: '월간' },
  { key: 'region', label: '지역별 외국인주민', sub: '연간' },
  { key: 'edu', label: '유학생·이주배경 학생', sub: '연간' },
] as const
type TabKey = (typeof TABS)[number]['key']

const TYPE_LABEL: Record<string, string> = {
  worker: '외국인근로자', marriage: '결혼이민자', student: '유학생', coethnic: '외국국적동포',
  otherForeign: '기타 외국인', naturalized: '한국국적 취득자', children: '외국인주민 자녀(출생)',
}

export function StatisticsClient({ orgCounts }: { orgCounts: OrgCounts }) {
  const [tab, setTab] = useState<TabKey>('stay')
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-10">
      <div role="tablist" aria-label="통계 구분" className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`panel-${t.key}`}
            onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${
              tab === t.key
                ? 'bg-[#1B3A6B] border-[#1B3A6B] text-white'
                : 'bg-white border-gray-200 text-gray-700 hover:border-[#1B3A6B]'
            }`}
          >
            {t.label} <span className={tab === t.key ? 'text-white/70' : 'text-gray-400'}>· {t.sub}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="mt-5">
        {tab === 'stay' && <StayTab />}
        {tab === 'region' && <RegionTab orgCounts={orgCounts} />}
        {tab === 'edu' && <EduTab />}
      </div>
    </div>
  )
}

/* ───────────── 공통 조각 ───────────── */

function Kpi({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: 'up' | 'down' }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-xl md:text-2xl font-bold text-[#1B3A6B]">{value}</p>
      {note && (
        <p className={`mt-1 text-xs ${tone === 'up' ? 'text-emerald-700' : tone === 'down' ? 'text-red-600' : 'text-gray-500'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

function Card({ title, children, desc }: { title: string; children: React.ReactNode; desc?: string }) {
  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 md:p-6">
      <h2 className="text-base font-bold text-gray-900">{title}</h2>
      {desc && <p className="text-xs text-gray-500 mt-1">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Source({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-xs text-gray-500 leading-relaxed">{children}</p>
}

function delta(cur: number, prev: number) {
  const d = cur - prev
  return { text: `${d >= 0 ? '▲' : '▼'} ${fmt(Math.abs(d))}명 (${d >= 0 ? '+' : '-'}${Math.abs((d / prev) * 100).toFixed(1)}%)`, tone: d >= 0 ? ('up' as const) : ('down' as const) }
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const blob = new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function CsvButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-[#1B3A6B]"
    >
      CSV 내려받기
    </button>
  )
}

const tooltipFmt = (v: unknown) => `${fmt(Number(v))}명`

/** 가로 막대(순위용) */
function HBar({ data, color = NAVY, height }: { data: { name: string; value: number }[]; color?: string; height?: number }) {
  return (
    <div role="img" aria-label="막대 차트. 아래 표와 같은 값입니다.">
      <ResponsiveContainer width="100%" height={height ?? Math.max(180, data.length * 28 + 20)}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickFormatter={(v) => fmt(Number(v))} fontSize={11} />
          <YAxis type="category" dataKey="name" width={84} fontSize={12} interval={0} />
          <Tooltip formatter={tooltipFmt} />
          <Bar dataKey="value" name="인원" fill={color} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-xs font-semibold text-[#1B3A6B]">표로 보기</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-500">
              {head.map((h) => <th key={h} scope="col" className="py-1.5 pr-3 font-medium whitespace-nowrap">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-gray-50">
                {r.map((c, j) => (
                  <td key={j} className="py-1.5 pr-3 whitespace-nowrap">{typeof c === 'number' ? fmt(c) : c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

/* ───────────── 탭 1: 체류·출입국(월간) ───────────── */

function StayTab() {
  const { months, latest, visaLabels } = stayData
  const cur = months[latest]
  const prevYm = `${Number(latest.slice(0, 4)) - 1}${latest.slice(4)}`
  const prev = months[prevYm]

  // 월 축을 연속으로 만들고 비어 있는 달(원본 첨부 오류)은 null → 선이 끊겨 보인다
  const series = useMemo(() => {
    const keys = Object.keys(months).sort()
    const out: { ym: string; label: string; total: number | null; long: number | null; short: number | null }[] = []
    let [y, m] = keys[0].split('-').map(Number)
    const [ey, em] = keys[keys.length - 1].split('-').map(Number)
    while (y < ey || (y === ey && m <= em)) {
      const ym = `${y}-${String(m).padStart(2, '0')}`
      const d = months[ym]
      out.push({ ym, label: monthLabel(ym), total: d?.total ?? null, long: d?.long ?? null, short: d?.short ?? null })
      m++
      if (m > 12) { m = 1; y++ }
    }
    return out
  }, [months])

  const nat = Object.entries(cur.nat).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, value]) => ({ name, value }))
  const visa = Object.entries(cur.visa).sort((a, b) => b[1] - a[1]).map(([code, value]) => ({ name: visaLabels[code], value }))
  const natRows = Object.entries(cur.nat).sort((a, b) => b[1] - a[1]).map(([name, value]) => {
    const p = prev?.nat[name]
    return [name, value, p ? `${value - p >= 0 ? '+' : ''}${fmt(value - p)}` : '-']
  })
  const yoy = prev ? delta(cur.total, prev.total) : null
  const missing = series.filter((s) => s.total === null).map((s) => s.label)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label={`체류외국인 (${latest.replace('-', '.')} 말)`} value={`${fmt(cur.total)}명`} note={yoy ? `전년 동월 대비 ${yoy.text}` : undefined} tone={yoy?.tone} />
        <Kpi label="장기체류" value={`${fmt(cur.long)}명`} note={`전체의 ${pct(cur.long, cur.total)}`} />
        <Kpi label="단기체류" value={`${fmt(cur.short)}명`} note={`전체의 ${pct(cur.short, cur.total)}`} />
        <Kpi label="비전문취업(E-9)" value={`${fmt(cur.visa.E9)}명`} note={prev ? `전년 동월 대비 ${delta(cur.visa.E9, prev.visa.E9).text}` : undefined} tone={prev ? delta(cur.visa.E9, prev.visa.E9).tone : undefined} />
      </div>

      <Card title="체류외국인 추이" desc="월말 기준 체류외국인 수(장기·단기 합계)">
        <div role="img" aria-label="월별 체류외국인 추이 선 차트. 아래 표와 같은 값입니다.">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={series} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" fontSize={11} interval={2} />
              <YAxis domain={['dataMin - 100000', 'dataMax + 50000']} tickFormatter={(v) => `${(Number(v) / 10000).toFixed(0)}만`} fontSize={11} width={44} />
              <Tooltip formatter={tooltipFmt} />
              <Legend />
              <Line type="monotone" dataKey="total" name="전체" stroke={NAVY} strokeWidth={2} dot={false} connectNulls={false} />
              <Line type="monotone" dataKey="long" name="장기체류" stroke={GOLD} strokeWidth={2} dot={false} connectNulls={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        {missing.length > 0 && (
          <p className="text-xs text-gray-500 mt-2">※ {missing.join(', ')}은 원본 첨부파일을 읽지 못해 표시하지 않았습니다.</p>
        )}
        <DataTable head={['월', '전체', '장기', '단기']} rows={series.filter((s) => s.total !== null).map((s) => [s.ym, s.total!, s.long!, s.short!])} />
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        <Card title="국적별 체류외국인 상위 10" desc={`${latest.replace('-', '.')} 말 기준`}>
          <HBar data={nat} />
          <DataTable head={['국적', '인원', '전년 동월 대비']} rows={natRows} />
        </Card>
        <Card title="체류자격별 현황" desc="주요 체류자격">
          <HBar data={visa} color={GOLD} />
        </Card>
      </div>

      <Source>
        출처: 법무부 출입국·외국인정책본부 「출입국·외국인정책 통계월보」 체류외국인 원본 통계표 ({latest.replace('-', '.')} 말 기준).{' '}
        <a className="underline" href={stayData.sourceUrl} target="_blank" rel="noopener noreferrer">법무부 출입국·외국인정책 통계</a>
        {' '}· ‘한국계중국인’은 중국 국적 동포로 중국과 별도 집계됩니다. 입국자 통계는 추후 추가 예정입니다.
      </Source>
    </div>
  )
}

/* ───────────── 탭 2: 지역별 외국인주민(연간) ───────────── */

function RegionTab({ orgCounts }: { orgCounts: OrgCounts }) {
  const { nation, sido, sigungu, year, baseDate } = residentData
  const [selSido, setSelSido] = useState<string>('전체')
  const [selSgg, setSelSgg] = useState<string>('')
  const d = delta(nation.total, RESIDENT_PREV_TOTAL)

  const sidoBars = [...sido].sort((a, b) => b.total - a.total).map((r) => ({ name: SIDO_SHORT[r.sido] ?? r.sido, value: r.total }))
  const sggOfSido = useMemo(
    () => sigungu.filter((r) => !r.parent && (selSido === '전체' || r.sido === selSido)).sort((a, b) => b.total - a.total),
    [sigungu, selSido],
  )
  const orgOf = (r: ResidentRow) => orgCounts.sigungu[regionKey(r.sido, r.parent ?? r.name)] ?? 0

  const focus: ResidentRow | undefined = useMemo(() => {
    if (selSido === '전체') return undefined
    if (selSgg) return sigungu.find((r) => r.sido === selSido && r.name === selSgg)
    return sido.find((r) => r.sido === selSido)
  }, [selSido, selSgg, sido, sigungu])

  const focusOrgs = focus
    ? selSgg ? orgCounts.sigungu[regionKey(focus.sido, selSgg)] ?? 0 : orgCounts.sido[focus.sido] ?? 0
    : 0
  const focusStudents = useMemo(() => {
    if (!focus) return null
    if (selSgg) return studentData.sigungu.find((s) => s.sido === focus.sido && s.name === selSgg)?.total ?? null
    return studentData.sido.find((s) => s.name === focus.sido)?.total ?? null
  }, [focus, selSgg])

  // 이주민은 많은데 회원단체가 없는 곳
  const gaps = useMemo(
    () => sigungu.filter((r) => !r.parent && orgOf(r) === 0).sort((a, b) => b.total - a.total).slice(0, 10),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sigungu, orgCounts],
  )

  function exportCsv() {
    downloadCsv(`외국인주민현황_${year}_시군구.csv`, [
      ['시도', '시군구', '총인구', '외국인주민', '비율(%)', ...Object.values(TYPE_LABEL), 'KIMA 회원단체 수'],
      ...sigungu.filter((r) => !r.parent).map((r) => [
        r.sido, r.name, r.pop, r.total, r.ratio, ...Object.keys(TYPE_LABEL).map((k) => r.types[k] ?? 0), orgOf(r),
      ]),
    ])
  }

  const focusNat = focus ? Object.entries(focus.nat).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value })) : []
  const focusTypes = focus ? Object.entries(TYPE_LABEL).map(([k, label]) => ({ name: label, value: focus.types[k] ?? 0 })).filter((t) => t.value > 0) : []

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label={`외국인주민 (${baseDate.replace(/-/g, '.')} 기준)`} value={`${fmt(nation.total)}명`} note={`전년 대비 ${d.text}`} tone={d.tone} />
        <Kpi label="총인구 대비" value={`${nation.ratio.toFixed(1)}%`} note="국민 20명 중 1명" />
        <Kpi label="외국인근로자" value={`${fmt(nation.types.worker)}명`} note={`외국인주민의 ${pct(nation.types.worker, nation.total)}`} />
        <Kpi label="결혼이민자" value={`${fmt(nation.types.marriage)}명`} note={`외국인주민의 ${pct(nation.types.marriage, nation.total)}`} />
      </div>

      <Card title="우리 지역 이주민 현황" desc="사역 지역을 고르면 그 지역의 외국인주민, 이주배경 학생, KIMA 회원단체 수를 보여 줍니다.">
        <div className="flex flex-wrap gap-2">
          <label className="text-xs text-gray-600">
            시·도
            <select
              className="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              value={selSido}
              onChange={(e) => { setSelSido(e.target.value); setSelSgg('') }}
            >
              <option value="전체">전체</option>
              {sido.map((r) => <option key={r.sido} value={r.sido}>{r.sido}</option>)}
            </select>
          </label>
          <label className="text-xs text-gray-600">
            시·군·구
            <select
              className="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-gray-50"
              value={selSgg}
              disabled={selSido === '전체'}
              onChange={(e) => setSelSgg(e.target.value)}
            >
              <option value="">{selSido === '전체' ? '시·도를 먼저 선택' : '전체'}</option>
              {sigungu.filter((r) => r.sido === selSido).map((r) => (
                <option key={r.name} value={r.name}>{r.parent ? `└ ${r.name}` : r.name}</option>
              ))}
            </select>
          </label>
        </div>

        {focus ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Kpi label={`${focus.name} 외국인주민`} value={`${fmt(focus.total)}명`} note={`주민 대비 ${focus.ratio.toFixed(1)}%`} />
              <Kpi label="이주배경 학생(초·중·고)" value={focusStudents === null ? '-' : `${fmt(focusStudents)}명`} note={`${studentData.year}.4.1 기준`} />
              <Kpi label="KIMA 회원단체" value={`${fmt(focusOrgs)}곳`} note={focusOrgs === 0 ? '등록된 단체 없음' : undefined} tone={focusOrgs === 0 ? 'down' : undefined} />
              <Kpi label="전국 순위(시·군·구)" value={selSgg ? `${sggRank(focus)}위` : '-'} note={selSgg ? `전국 ${sigungu.filter((r) => !r.parent).length}곳 중` : '시·군·구 선택 시 표시'} />
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">유형별</h3>
                <HBar data={focusTypes} color={TEAL} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">국적별 (한국국적 미보유자, 상위)</h3>
                {focusNat.length ? <HBar data={focusNat} color={GOLD} /> : <p className="text-xs text-gray-500">국적별 값이 없습니다.</p>}
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-500">시·도를 선택해 주세요.</p>
        )}
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        <Card title="시·도별 외국인주민" desc="단위: 명">
          <HBar data={sidoBars} height={460} />
        </Card>
        <Card
          title={selSido === '전체' ? '시·군·구 순위 상위 15' : `${selSido} 시·군·구 순위`}
          desc="※ 회원단체 수는 KIMA 디렉토리에 공개된 단체의 주소 기준입니다."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
                  <th scope="col" className="py-2 pr-2 font-medium">순위</th>
                  <th scope="col" className="py-2 pr-2 font-medium">지역</th>
                  <th scope="col" className="py-2 pr-2 font-medium text-right">외국인주민</th>
                  <th scope="col" className="py-2 pr-2 font-medium text-right">비율</th>
                  <th scope="col" className="py-2 font-medium text-right">회원단체</th>
                </tr>
              </thead>
              <tbody>
                {sggOfSido.slice(0, selSido === '전체' ? 15 : 30).map((r, i) => (
                  <tr key={r.sido + r.name} className="border-b border-gray-50">
                    <td className="py-2 pr-2 text-gray-500">{i + 1}</td>
                    <td className="py-2 pr-2 whitespace-nowrap">{selSido === '전체' ? `${SIDO_SHORT[r.sido]} ${r.name}` : r.name}</td>
                    <td className="py-2 pr-2 text-right">{fmt(r.total)}</td>
                    <td className="py-2 pr-2 text-right">{r.ratio.toFixed(1)}%</td>
                    <td className={`py-2 text-right ${orgOf(r) === 0 ? 'text-red-600 font-semibold' : ''}`}>{orgOf(r) === 0 ? '없음' : `${orgOf(r)}곳`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card title="이주민은 많은데 회원단체가 없는 지역" desc="외국인주민 수 기준 상위 10곳 — 새 협력단체를 찾아볼 만한 지역입니다.">
        <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          {gaps.map((r, i) => (
            <li key={r.sido + r.name} className="flex justify-between border-b border-gray-50 pb-1.5">
              <span><span className="text-gray-400 mr-2">{i + 1}</span>{SIDO_SHORT[r.sido]} {r.name}</span>
              <span className="font-semibold text-[#1B3A6B]">{fmt(r.total)}명</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-gray-500 mt-3">
          공개 단체 {orgCounts.total}곳 중 주소로 지역을 확인한 단체는 {orgCounts.located}곳입니다. 주소가 없거나 식별되지 않은 단체는 집계에서 빠집니다.
        </p>
      </Card>

      <div className="flex justify-end"><CsvButton onClick={exportCsv} /></div>
      <Source>
        출처: 행정안전부 「{year} 지방자치단체 외국인주민 현황」 ({baseDate.replace(/-/g, '.')} 기준).{' '}
        <a className="underline" href="https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardList.do?bbsId=BBSMSTR_000000000014" target="_blank" rel="noopener noreferrer">행정안전부 통계 자료실</a>
        {' '}· 외국인주민 = 한국국적을 가지지 않은 자 + 한국국적 취득자 + 외국인주민 자녀(출생). 시 아래 구(예: 수원시 영통구)는 시에 합산해 순위에 넣었습니다. 이주배경 학생은 교육부·KEDI 교육기본통계({studentData.baseDate.replace(/-/g, '.')} 기준)입니다.
      </Source>
    </div>
  )

  function sggRank(r: ResidentRow) {
    const list = sigungu.filter((x) => !x.parent).sort((a, b) => b.total - a.total)
    const idx = list.findIndex((x) => x.sido === r.sido && x.name === (r.parent ?? r.name))
    return idx + 1
  }
}

/* ───────────── 탭 3: 유학생·이주배경 학생(연간) ───────────── */

function EduTab() {
  const { trend, nat, sido, year, baseDate } = studentData
  const cur = trend[trend.length - 1]
  const prev = trend[trend.length - 2]
  const d = delta(cur.total, prev.total)
  const fs = foreignStudents
  const fsD = delta(fs.total[2026], fs.total[2025])

  const natBars = Object.entries(nat).filter(([k]) => k !== '기타').slice(0, 10).map(([name, value]) => ({ name: name.replace('러시아 및 중앙아시아(한국계)', '고려인(러·중앙)'), value }))
  const sidoBars = sido.map((s) => ({ name: SIDO_SHORT[s.name] ?? s.name, value: s.total }))
  const trendData = trend.filter((t) => t.year >= 2012)

  const fsCompare = fs.nat2026.map((n) => ({
    name: n.name,
    '2025': fs.nat2025.find((p) => p.name === n.name)?.value ?? 0,
    '2026': n.value,
  }))

  function exportCsv() {
    downloadCsv(`이주배경학생_시도별_${year}.csv`, [
      ['시도', '전체', '초등학교', '중학교', '고등학교', '각종학교'],
      ...sido.map((s) => [s.name, s.total, s.elementary, s.middle, s.high, s.other]),
    ])
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label={`이주배경 학생 (${year}.4.1)`} value={`${fmt(cur.total)}명`} note={`전년 대비 ${d.text}`} tone={d.tone} />
        <Kpi label="고등학생" value={`${fmt(cur.high)}명`} note={`전년 대비 ${delta(cur.high, prev.high).text}`} tone={delta(cur.high, prev.high).tone} />
        <Kpi label="외국인 유학생(고등교육기관)" value={`${fmt(fs.total[2026])}명`} note={`전년 대비 ${fsD.text}`} tone={fsD.tone} />
        <Kpi label="유학생 학위과정" value={`${fmt(fs.degree)}명`} note={`비학위과정 ${fmt(fs.nonDegree)}명`} />
      </div>

      <Card title="이주배경 학생 추이" desc="초·중·고·각종학교 재학생, 매년 4월 1일 기준. 2012년 이후 전체 기간">
        <div role="img" aria-label="연도별 이주배경 학생 수 누적 막대 차트. 아래 표와 같은 값입니다.">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={trendData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" fontSize={11} />
              <YAxis tickFormatter={(v) => `${(Number(v) / 10000).toFixed(0)}만`} fontSize={11} width={40} />
              <Tooltip formatter={tooltipFmt} />
              <Legend />
              <Bar dataKey="elementary" name="초등학교" stackId="a" fill={NAVY} />
              <Bar dataKey="middle" name="중학교" stackId="a" fill={GOLD} />
              <Bar dataKey="high" name="고등학교" stackId="a" fill={TEAL} />
              <Bar dataKey="other" name="각종학교" stackId="a" fill={GRAY} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <DataTable head={['연도', '전체', '초등', '중등', '고등', '각종']} rows={trendData.map((t) => [String(t.year), t.total, t.elementary, t.middle, t.high, t.other])} />
      </Card>

      <div className="grid md:grid-cols-2 gap-5">
        <Card title="부모 출신국별 (이주배경 학생)" desc={`${year}.4.1 기준, 상위 10`}>
          <HBar data={natBars} color={GOLD} />
        </Card>
        <Card title="시·도별 (이주배경 학생)" desc="단위: 명">
          <HBar data={sidoBars} height={460} />
        </Card>
      </div>

      <Card title="외국인 유학생 국적별" desc="고등교육기관 외국 학생(학위+비학위), 상위 5개국">
        <div role="img" aria-label="국적별 유학생 2025년과 2026년 비교 막대 차트. 아래 표와 같은 값입니다.">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={fsCompare} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" fontSize={12} />
              <YAxis tickFormatter={(v) => `${(Number(v) / 10000).toFixed(0)}만`} fontSize={11} width={40} />
              <Tooltip formatter={tooltipFmt} />
              <Legend />
              <Bar dataKey="2025" fill={GRAY} />
              <Bar dataKey="2026" fill={NAVY} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <DataTable head={['국적', '2025', '2026']} rows={fsCompare.map((r) => [r.name, r['2025'], r['2026']])} />
        <p className="text-xs text-gray-500 mt-2">
          2026년 베트남 유학생이 처음으로 중국을 앞질렀습니다. 법무부 체류 통계(월말 기준)와 교육부 통계(4월 1일 기준)는 집계 시점·범위가 달라 숫자가 다릅니다.
        </p>
      </Card>

      <div className="flex justify-end"><CsvButton onClick={exportCsv} /></div>
      <Source>
        출처: 이주배경 학생 — 교육부·한국교육개발원 교육통계서비스(KESS) 「유초중등 행정구역별 부모출신국가별 이주배경 학생수」 ({baseDate.replace(/-/g, '.')} 기준).{' '}
        <a className="underline" href="https://kess.kedi.re.kr/post/6670404?itemCode=04&menuId=m_02_04_03" target="_blank" rel="noopener noreferrer">KESS 원본</a>
        <br />
        외국인 유학생 — {fs.source}, 보도 인용값입니다.{' '}
        <a className="underline" href={fs.sourceUrl} target="_blank" rel="noopener noreferrer">보도 원문</a>
        {' '}· 이주배경 학생 = 국제결혼가정(국내출생·중도입국) + 외국인가정 자녀.
      </Source>
    </div>
  )
}
