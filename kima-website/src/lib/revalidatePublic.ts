// 공개 페이지 캐시 갱신 모음.
//
// 홈(5분)·단체 디렉토리(5분)·스토리 목록(30분)은 revalidate 로 캐시된다.
// 관리자나 회원이 데이터를 바꾸면 이 함수들로 해당 캐시를 바로 비워서 변경이 즉시 보이게 한다.
// → 캐시되는 페이지를 새로 만들거나, 그 페이지에 보이는 데이터를 바꾸는 API 를 새로 만들 때 여기에 연결할 것.
import { revalidatePath } from 'next/cache'

/**
 * 캐시 갱신 실패가 이미 성공한 저장(DB 변경)을 500 오류로 바꾸면 안 되므로 예외는 삼키고 로그만 남긴다.
 * (실패해도 revalidate 시간이 지나면 어차피 갱신된다)
 */
function revalidate(path: string) {
  try {
    revalidatePath(path)
  } catch (err) {
    console.error(`[revalidate] ${path} 캐시 갱신 실패:`, err instanceof Error ? err.message : err)
  }
}

/** /story/* 목록 중 revalidate 가 걸린 페이지 */
const STORY_LIST_PATHS = [
  '/story/columns',
  '/story/event-promo',
  '/story/field',
  '/story/media',
  '/story/news',
  '/story/notice',
  '/story/qna',
  '/story/rest',
] as const

/** 홈 (게시판·일정·팝업·자료·뉴스·통계 숫자가 모여 있음) */
export function revalidateHome() {
  revalidate('/')
}

/** 스토리·칼럼을 바꿨을 때: 홈 + 스토리 목록 */
export function revalidateStories() {
  revalidateHome()
  for (const path of STORY_LIST_PATHS) revalidate(path)
}

/** 단체를 바꿨을 때: 홈(단체 수) + 디렉토리 */
export function revalidateDirectory() {
  revalidateHome()
  revalidate('/directory')
  revalidate('/statistics') // 통계 화면의 '회원단체 수' 겹쳐보기
}

/** Q&A 질문·답변을 바꿨을 때 */
export function revalidateQna() {
  revalidate('/story/qna')
}
