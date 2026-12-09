import { describe, it, expect } from 'vitest'
import { daysLeft, effectiveStatus, grantData, formatKoreanDate } from '@/lib/grants'

describe('grants', () => {
  const open = grantData.grants.find((g) => g.deadline === '2026-12-13')!
  it('마감일 당일까지는 신청가능, 다음 날부터 마감', () => {
    expect(effectiveStatus(open, '2026-12-13')).toBe('open')
    expect(effectiveStatus(open, '2026-12-14')).toBe('closed')
  })
  it('D-day 계산', () => {
    expect(daysLeft('2026-12-13', '2026-12-09')).toBe(4)
    expect(daysLeft(null, '2026-12-09')).toBeNull()
  })
  it('수시 접수는 마감 처리되지 않음', () => {
    const rolling = grantData.grants.find((g) => g.status === 'open' && !g.deadline)!
    expect(effectiveStatus(rolling, '2030-01-01')).toBe('open')
  })
  it('날짜 표기', () => expect(formatKoreanDate('2026-12-09')).toBe('2026년 12월 9일'))
})
