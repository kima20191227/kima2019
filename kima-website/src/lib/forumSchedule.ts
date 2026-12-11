// 2026 제5회 KIMA 포럼 일정표 (최종_1117 기준) — 자료실에서 자료를 일정 순서대로 묶어 보여 줄 때 쓴다.
// 자료의 meta.json 에 day(1~3)와 session(아래 id)을 적으면 해당 칸에 나타난다.
// 이 파일은 브라우저에서도 import 할 수 있다 (서버 전용 코드 금지).

export type ForumDay = {
  day: 1 | 2 | 3
  label: string // 12. 8 (화)
  short: string // 첫째 날
}

export type ForumSession = {
  id: string
  day: 1 | 2 | 3
  time: string
  title: string
  note?: string
}

export const FORUM_DAYS: ForumDay[] = [
  { day: 1, label: '12. 8 (화)', short: '첫째 날' },
  { day: 2, label: '12. 9 (수)', short: '둘째 날' },
  { day: 3, label: '12. 10 (목)', short: '셋째 날' },
]

export const FORUM_SESSIONS: ForumSession[] = [
  // 첫째 날
  { id: 'd1-opening', day: 1, time: '14:00–15:00', title: '개회예배 · 축사' },
  { id: 'd1-keynote', day: 1, time: '15:00–15:50', title: 'Keynote · 특강 1', note: 'Reflection & Outlook / 한국의 이민정책 변화' },
  { id: 'd1-group1', day: 1, time: '16:00–17:30', title: '조별 토론 1', note: '각자 사역 소개 (어제·오늘)' },
  { id: 'd1-evening', day: 1, time: '19:00–21:00', title: '저녁집회' },
  // 둘째 날
  { id: 'd2-chapel', day: 2, time: '07:00–07:30', title: 'Morning Chapel' },
  { id: 'd2-session1', day: 2, time: '09:00–10:30', title: 'Session 1 · 영역별 발제', note: '이주민의 창으로 본 한국 이주민 선교 — 현지인 사역자' },
  { id: 'd2-group2', day: 2, time: '10:30–12:00', title: '조별 토론 2', note: '오늘 이주민 사역현실 — 문제와 비전' },
  { id: 'd2-session2', day: 2, time: '14:00–16:00', title: 'Session 2 · 대상별 발제', note: '이주민의 창으로 본 한국 이주민 선교 — 한국 사역자' },
  { id: 'd2-group3', day: 2, time: '16:00–17:30', title: '조별 토론 3', note: '미래 방향' },
  { id: 'd2-evening', day: 2, time: '19:00–21:00', title: '저녁집회' },
  // 셋째 날
  { id: 'd3-session3', day: 3, time: '09:00–11:00', title: 'Session 3 · 우리의 눈으로 미래를 본다' },
  { id: 'd3-conclusion', day: 3, time: '11:00–12:30', title: '조별 토론 결론 발표', note: '영역별 · 대상별' },
  { id: 'd3-wrapup', day: 3, time: '12:30–12:50', title: 'Wrap-Up · 기도' },
]

export const forumSessionById = (id: string | undefined) => FORUM_SESSIONS.find((s) => s.id === id)
