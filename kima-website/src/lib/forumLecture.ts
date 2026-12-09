// 2026 KIMA 포럼 특강 자료 (송인선 박사 「한국의 이주민 정책 변화와 흐름」)
// 슬라이드 JPG·PDF·PPTX는 비공개 Supabase 버킷에 있고, 로그인 회원만 볼 수 있다.
// 올리는 방법: scripts/upload-forum-lecture.mjs 상단 설명 참고.

export const LECTURE_BUCKET = 'forum-lectures'

export const LECTURE_INFO = {
  title: '한국의 이주민 정책 변화와 흐름',
  subtitle: '노동력 관리에서 정주·상생으로, 그리고 이주시대 교회의 새로운 사명',
  speaker: '송인선 박사 (사단법인 경기글로벌센터 대표)',
} as const

/** 슬라이드 수 (PPT 37장) */
export const LECTURE_SLIDE_COUNT = 37

/** 슬라이드 파일명: s01.jpg ~ s37.jpg */
export const lectureSlideName = (n: number) => `s${String(n).padStart(2, '0')}.jpg`

/** 버킷 안의 허용 파일명 (경로 조작 방지용 화이트리스트) */
export const LECTURE_FILE_NAME_PATTERN = /^(s\d{2}\.jpg|lecture\.pdf|lecture\.pptx)$/

/** 다운로드 시 저장될 파일명 */
export const LECTURE_DOWNLOAD_NAMES: Record<string, string> = {
  'lecture.pdf': '한국의_이주민_정책_변화(송인선).pdf',
  'lecture.pptx': '한국의_이주민_정책_변화(송인선).pptx',
}

export const lectureFileUrl = (name: string) => `/api/forum2026/lecture/${name}`
