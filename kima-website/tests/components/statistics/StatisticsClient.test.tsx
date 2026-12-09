import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// jsdom 에는 크기가 없어 차트가 그려지지 않으므로 recharts 는 가볍게 대체한다
vi.mock('recharts', () => {
  const Box = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>
  return {
    ResponsiveContainer: Box, BarChart: Box, LineChart: Box, Bar: Box, Line: Box, XAxis: Box, YAxis: Box,
    CartesianGrid: Box, Tooltip: Box, Legend: Box,
  }
})

import { StatisticsClient } from '@/components/statistics/StatisticsClient'

const counts = { sido: { 경기도: 3 }, sigungu: { '경기도|안산시': 2 }, located: 3, total: 4 }

describe('StatisticsClient', () => {
  it('처음에는 체류·출입국 탭을 보여 주고 출처를 표시한다', () => {
    render(<StatisticsClient orgCounts={counts} />)
    expect(screen.getByRole('tab', { name: /체류·출입국/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText(/법무부 출입국·외국인정책본부/)).toBeInTheDocument()
  })

  it('지역 탭에서 시도·시군구를 고르면 해당 지역 단체 수가 나온다', async () => {
    const user = userEvent.setup()
    render(<StatisticsClient orgCounts={counts} />)
    await user.click(screen.getByRole('tab', { name: /지역별 외국인주민/ }))
    expect(screen.getByText('시·도를 선택해 주세요.')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('시·도'), '경기도')
    await user.selectOptions(screen.getByLabelText('시·군·구'), '안산시')
    expect(screen.getByText('안산시 외국인주민')).toBeInTheDocument()
    expect(screen.getAllByText('2곳').length).toBeGreaterThan(0)
  })

  it('학생 탭에서 CSV 버튼과 출처가 보인다', async () => {
    const user = userEvent.setup()
    render(<StatisticsClient orgCounts={counts} />)
    await user.click(screen.getByRole('tab', { name: /유학생·이주배경 학생/ }))
    expect(screen.getByRole('button', { name: 'CSV 내려받기' })).toBeInTheDocument()
    expect(screen.getByText(/교육통계서비스\(KESS\)/)).toBeInTheDocument()
  })
})
