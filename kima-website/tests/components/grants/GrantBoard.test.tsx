import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GrantBoard } from '@/components/grants/GrantBoard'
import type { Grant } from '@/lib/grants'

const base = { organizer: '기관', status: 'open' as const }
const grants: Grant[] = [
  { ...base, id: 'late', title: '늦은 공모', organizer: '우양재단', deadline: '2026-12-31', link: 'https://example.org/late' },
  { ...base, id: 'soon', title: '임박 공모', deadline: '2026-12-11', link: 'https://example.org/soon' },
  { ...base, id: 'rolling', title: '수시 공모', deadline: null, deadlineNote: '수시 접수' },
  { ...base, id: 'gone', title: '지난 공모', deadline: '2026-12-01' },
  { ...base, id: 'warn', title: '개인 신청 공모', deadline: '2027-01-10', warning: '단체 공모 아님, 개인 신청' },
  { id: 'up', title: '예정 공모', organizer: '기관', status: 'upcoming', expectedPeriod: '2027년 1월' },
]

const titles = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('GrantBoard', () => {
  const today = '2026-12-09'

  it('마감일 임박순으로 정렬하고 수시는 뒤, 마감은 맨 뒤에 둔다', () => {
    render(<GrantBoard grants={grants} initialToday={today} />)
    expect(titles()).toEqual(['임박 공모', '늦은 공모', '개인 신청 공모', '수시 공모', '예정 공모', '지난 공모'])
  })

  it('마감일이 지난 항목은 자동으로 마감 상태가 된다', () => {
    render(<GrantBoard grants={grants} initialToday={today} />)
    expect(screen.getByRole('tab', { name: /^마감 1$/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /^신청가능 4$/ })).toBeInTheDocument()
  })

  it('D-day를 표시한다', () => {
    render(<GrantBoard grants={grants} initialToday={today} />)
    expect(screen.getByText('D-2')).toBeInTheDocument()
  })

  it('필터 탭이 동작한다', async () => {
    const user = userEvent.setup()
    render(<GrantBoard grants={grants} initialToday={today} />)
    await user.click(screen.getByRole('tab', { name: /^마감/ }))
    expect(titles()).toEqual(['지난 공모'])
    await user.click(screen.getByRole('tab', { name: /^예정/ }))
    expect(titles()).toEqual(['예정 공모'])
    expect(screen.getByText('공식 공고 전 예상 일정입니다')).toBeInTheDocument()
  })

  it('기관명·사업명으로 검색한다', async () => {
    const user = userEvent.setup()
    render(<GrantBoard grants={grants} initialToday={today} />)
    const box = screen.getByLabelText('기관명·사업명 검색')
    await user.type(box, '우양')
    expect(titles()).toEqual(['늦은 공모'])
    await user.clear(box)
    await user.type(box, '없는검색어')
    expect(screen.getByText('조건에 맞는 공모사업이 없습니다.')).toBeInTheDocument()
  })

  it('경고 문구와 새 탭 원문 링크를 표시한다', () => {
    render(<GrantBoard grants={grants} initialToday={today} />)
    expect(screen.getByText(/단체 공모 아님, 개인 신청/)).toBeInTheDocument()
    const card = screen.getByText('임박 공모').closest('li')!
    const link = within(card).getByRole('link', { name: /원문 보기/ })
    expect(link).toHaveAttribute('href', 'https://example.org/soon')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('항목이 없는 상태 탭은 숨긴다', () => {
    render(<GrantBoard grants={grants.filter((g) => g.status === 'open' && g.id !== 'gone')} initialToday={today} />)
    expect(screen.queryByRole('tab', { name: /^예정/ })).toBeNull()
    expect(screen.queryByRole('tab', { name: /^마감/ })).toBeNull()
  })
})
