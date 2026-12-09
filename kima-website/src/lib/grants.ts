import { z } from 'zod'
import raw from '@/data/grants.json'

const grantSchema = z.object({
  id: z.string(),
  title: z.string(),
  organizer: z.string(),
  status: z.enum(['open', 'upcoming']),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  deadlineNote: z.string().optional(),
  expectedPeriod: z.string().optional(),
  eligibility: z.string().optional(),
  scale: z.string().optional(),
  applyMethod: z.string().optional(),
  link: z.url({ protocol: /^https?$/ }).optional(),
  contact: z.string().optional(),
  note: z.string().optional(),
  warning: z.string().optional(),
})

const dataSchema = z.object({
  lastUpdated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  grants: z.array(grantSchema),
  notices: z.array(z.string()),
})

export type Grant = z.infer<typeof grantSchema>
export type GrantStatus = 'open' | 'upcoming' | 'closed'

export const grantData = dataSchema.parse(raw)

/** 'YYYY-MM-DD' → 'YYYY년 M월 D일' */
export function formatKoreanDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일`
}

/** 한국 시간 기준 오늘 'YYYY-MM-DD' */
export function todayKst(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(now)
}

function dayNumber(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}

/** 마감일까지 남은 일수 (오늘이면 0, 지났으면 음수). 마감일 없으면 null */
export function daysLeft(deadline: string | null | undefined, today: string): number | null {
  if (!deadline) return null
  return dayNumber(deadline) - dayNumber(today)
}

/** 마감일이 오늘보다 지나면 자동으로 'closed' */
export function effectiveStatus(g: Grant, today: string): GrantStatus {
  if (g.status === 'open' && g.deadline && daysLeft(g.deadline, today)! < 0) return 'closed'
  return g.status
}
