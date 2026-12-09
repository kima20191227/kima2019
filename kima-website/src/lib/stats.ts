// 이주민 통계(/statistics)용 데이터 타입과 계산 함수.
// 데이터 파일(src/data/stats/*.json)은 scripts/stats/*.py 가 공공기관 원본 xlsx 에서 만든다.
import residents from '@/data/stats/foreign-residents.json'
import stay from '@/data/stats/stay-monthly.json'
import students from '@/data/stats/migrant-students.json'

export type ResidentRow = {
  sido: string
  name: string
  pop: number
  total: number
  ratio: number
  types: Record<string, number>
  nat: Record<string, number>
  parent?: string
}

export const residentData = residents as unknown as {
  year: number
  baseDate: string
  nation: ResidentRow
  sido: ResidentRow[]
  sigungu: ResidentRow[]
}

export type StayMonth = {
  total: number
  short: number
  long: number
  visa: Record<string, number>
  nat: Record<string, number>
}
export const stayData = stay as unknown as {
  source: string
  sourceUrl: string
  latest: string
  visaLabels: Record<string, string>
  months: Record<string, StayMonth>
}

export type StudentTrend = { year: number; total: number; elementary: number; middle: number; high: number; other: number }
export const studentData = students as unknown as {
  baseDate: string
  year: number
  trend: StudentTrend[]
  sido: (Omit<StudentTrend, 'year'> & { name: string })[]
  sigungu: { sido: string; name: string; total: number }[]
  nat: Record<string, number>
}

// 교육부·KEDI 2026 교육기본통계 발표(2026-08-26) 보도 내용. 원본 xlsx 가 아니라 보도 인용이므로 표기에 출처를 함께 둔다.
export const foreignStudents = {
  baseDate: '2026-04-01',
  source: '교육부·한국교육개발원 2026 교육기본통계(고등교육기관 외국 학생)',
  sourceUrl: 'https://www.etoday.co.kr/news/view/2617421',
  total: { 2025: 253434, 2026: 307464 },
  degree: 223191,
  nonDegree: 84273,
  nat2026: [
    { name: '베트남', value: 96834 },
    { name: '중국', value: 78890 },
    { name: '우즈베키스탄', value: 20876 },
    { name: '네팔', value: 20118 },
    { name: '몽골', value: 17189 },
  ],
  nat2025: [
    { name: '중국', value: 76541 },
    { name: '베트남', value: 75144 },
    { name: '우즈베키스탄', value: 15786 },
    { name: '몽골', value: 15270 },
    { name: '네팔', value: 12784 },
  ],
}

// 행안부 발표(2025.11.1 기준): 전년 대비 증가분. 보도자료 인용.
export const RESIDENT_PREV_TOTAL = 2583626 // 2024년 = 2,662,967 − 79,341

export const SIDO_SHORT: Record<string, string> = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주',
  대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원',
  충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북', 전라남도: '전남', 경상북도: '경북',
  경상남도: '경남', 제주특별자치도: '제주',
}

const SIDO_ALIAS: Record<string, string> = {
  서울: '서울특별시', 서울시: '서울특별시', 서울특별시: '서울특별시',
  부산: '부산광역시', 부산시: '부산광역시', 부산광역시: '부산광역시',
  대구: '대구광역시', 대구시: '대구광역시', 대구광역시: '대구광역시',
  인천: '인천광역시', 인천시: '인천광역시', 인천광역시: '인천광역시',
  광주: '광주광역시', 광주시: '광주광역시', 광주광역시: '광주광역시',
  대전: '대전광역시', 대전시: '대전광역시', 대전광역시: '대전광역시',
  울산: '울산광역시', 울산시: '울산광역시', 울산광역시: '울산광역시',
  세종: '세종특별자치시', 세종시: '세종특별자치시', 세종특별자치시: '세종특별자치시',
  경기: '경기도', 경기도: '경기도',
  강원: '강원특별자치도', 강원도: '강원특별자치도', 강원특별자치도: '강원특별자치도',
  충북: '충청북도', 충청북도: '충청북도', 충남: '충청남도', 충청남도: '충청남도',
  전북: '전북특별자치도', 전라북도: '전북특별자치도', 전북특별자치도: '전북특별자치도',
  전남: '전라남도', 전라남도: '전라남도',
  경북: '경상북도', 경상북도: '경상북도', 경남: '경상남도', 경상남도: '경상남도',
  제주: '제주특별자치도', 제주도: '제주특별자치도', 제주특별자치도: '제주특별자치도',
}

/** 시군구 이름이 시도 안에서 유일하게 정해지는 조회표 (구가 아닌 '시·군·구' 본체 행만) */
const sggIndex = (() => {
  const map = new Map<string, Set<string>>() // 시군구 → 시도 목록
  for (const r of residentData.sigungu) {
    if (r.parent) continue
    if (!map.has(r.name)) map.set(r.name, new Set())
    map.get(r.name)!.add(r.sido)
  }
  return map
})()

export const regionKey = (sido: string, name: string) => `${sido}|${name}`

/** 주소 문자열에서 시도·시군구를 찾는다. 못 찾으면 null. 단체 주소는 표기가 제각각이라 느슨하게 맞춘다. */
export function locateAddress(address: string | null | undefined): { sido: string; sigungu: string | null } | null {
  if (!address) return null
  const tokens = address.replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 4)
  let sido: string | null = null
  for (const t of tokens.slice(0, 2)) {
    if (SIDO_ALIAS[t]) { sido = SIDO_ALIAS[t]; break }
  }
  let sigungu: string | null = null
  for (const t of tokens) {
    if (!/[시군구]$/.test(t) || SIDO_ALIAS[t]) continue
    const cands = sggIndex.get(t)
    if (!cands) continue
    if (sido ? cands.has(sido) : cands.size === 1) {
      sido = sido ?? [...cands][0]
      sigungu = t
      break
    }
  }
  return sido ? { sido, sigungu } : null
}

/** 주소 목록 → 시도별·시군구별 단체 수 */
export function countOrgsByRegion(addresses: (string | null | undefined)[]) {
  const sido: Record<string, number> = {}
  const sigungu: Record<string, number> = {}
  let located = 0
  for (const a of addresses) {
    const loc = locateAddress(a)
    if (!loc) continue
    located++
    sido[loc.sido] = (sido[loc.sido] ?? 0) + 1
    if (loc.sigungu) sigungu[regionKey(loc.sido, loc.sigungu)] = (sigungu[regionKey(loc.sido, loc.sigungu)] ?? 0) + 1
  }
  return { sido, sigungu, located, total: addresses.length }
}

export const fmt = (n: number) => n.toLocaleString('ko-KR')

export const pct = (a: number, b: number, digits = 1) => (b === 0 ? '-' : `${((a / b) * 100).toFixed(digits)}%`)

/** CSV 문자열 (엑셀에서 한글이 깨지지 않도록 호출 쪽에서 BOM 을 붙인다) */
export function toCsv(rows: (string | number)[][]) {
  return rows
    .map((r) => r.map((c) => {
      const s = String(c)
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
    }).join(','))
    .join('\r\n')
}

export const monthLabel = (ym: string) => `${ym.slice(2, 4)}.${ym.slice(5)}`
