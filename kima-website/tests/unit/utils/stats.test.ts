import { describe, expect, it } from 'vitest'
import {
  RESIDENT_PREV_TOTAL, countOrgsByRegion, locateAddress, residentData, stayData, studentData, toCsv,
} from '@/lib/stats'

describe('통계 데이터 정합성', () => {
  it('외국인주민: 시도 합계가 전국과 같고 전국 순위 1위는 안산시다', () => {
    expect(residentData.sido.reduce((s, r) => s + r.total, 0)).toBe(residentData.nation.total)
    expect(residentData.nation.total - RESIDENT_PREV_TOTAL).toBe(79341)
    const top = residentData.sigungu.filter((r) => !r.parent).sort((a, b) => b.total - a.total)[0]
    expect(top.name).toBe('안산시')
  })
  it('같은 이름의 구(중구 등)가 시도별로 따로 들어 있다 — 덮어쓰기 회귀 방지', () => {
    expect(residentData.sigungu.filter((r) => r.name === '중구').length).toBe(6)
    expect(residentData.sigungu.filter((r) => !r.parent).length).toBe(229)
  })
  it('이주배경 학생: 시도 합계가 최신 연도 전체와 같다', () => {
    const last = studentData.trend[studentData.trend.length - 1]
    expect(studentData.sido.reduce((s, r) => s + r.total, 0)).toBe(last.total)
    expect(studentData.trend.find((t) => t.year === 2025)?.total).toBe(202208)
  })
  it('월간 체류: 장기+단기 = 전체이고 최신 월이 들어 있다', () => {
    const m = stayData.months[stayData.latest]
    expect(m.long + m.short).toBe(m.total)
    expect(Object.keys(stayData.months).length).toBeGreaterThan(12)
  })
})

describe('locateAddress', () => {
  it('시도 약칭·정식 명칭을 같은 시도로 본다', () => {
    expect(locateAddress('서울 서초구 서초대로73길 37')).toEqual({ sido: '서울특별시', sigungu: '서초구' })
    expect(locateAddress('서울시 구로구 디지털로 1')?.sido).toBe('서울특별시')
    expect(locateAddress('경기도 고양시 일산 서구경의로 956')).toEqual({ sido: '경기도', sigungu: '고양시' })
  })
  it('시도 없이 시군구만 있으면 유일할 때만 찾는다', () => {
    expect(locateAddress('군포시 산본천로 188-1')).toEqual({ sido: '경기도', sigungu: '군포시' })
    expect(locateAddress('중구 어딘가 1')).toBeNull() // 중구는 여러 시도에 있다
  })
  it('빈 값은 null', () => {
    expect(locateAddress(null)).toBeNull()
    expect(locateAddress('')).toBeNull()
  })
})

describe('countOrgsByRegion', () => {
  it('시도·시군구별로 센다', () => {
    const r = countOrgsByRegion(['경기 화성시 남양읍 1', '경기도 화성시 2', '부산 금정구 3', null, '모름'])
    expect(r.sido['경기도']).toBe(2)
    expect(r.sigungu['경기도|화성시']).toBe(2)
    expect(r.sigungu['부산광역시|금정구']).toBe(1)
    expect(r.located).toBe(3)
    expect(r.total).toBe(5)
  })
})

describe('toCsv', () => {
  it('쉼표·따옴표를 이스케이프한다', () => {
    expect(toCsv([['a,b', 'c"d', 1]])).toBe('"a,b","c""d",1')
  })
})
