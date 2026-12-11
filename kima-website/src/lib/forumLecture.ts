// 2026 KIMA 포럼 자료실 (특강·발표 자료). 자료는 여러 개를 계속 추가할 수 있다.
//
// 파일은 비공개 Supabase 버킷에 자료별 폴더(slug)로 저장되고, 로그인 회원만 볼 수 있다.
//   forum-lectures/<slug>/meta.json                 제목·발표자·슬라이드 수 등
//   forum-lectures/<slug>/s01.jpg, s02.jpg …        슬라이드 이미지
//   forum-lectures/<slug>/lecture.pdf, lecture.pptx 다운로드용 (있는 것만 표시)
// 새 자료는 코드 수정 없이 scripts/upload-forum-lecture.mjs 로 올리면 목록에 자동으로 나타난다.
//
// 이 파일은 브라우저에서도 import 하므로 서버 전용 코드를 넣지 말 것 (→ forumLectureServer.ts).

import { z } from 'zod'

export const LECTURE_BUCKET = 'forum-lectures'

/** 자료 폴더 이름: 영문 소문자·숫자·하이픈 (예: song-inseon) */
export const LECTURE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/

/** 폴더 안의 허용 파일명 (경로 조작 방지용 화이트리스트) */
export const LECTURE_FILE_NAME_PATTERN = /^(s\d{2,3}\.jpg|lecture\.pdf|lecture\.pptx|video\.mp4|poster\.jpg)$/

export const lectureMetaSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  speaker: z.string().optional(),
  /** 슬라이드 수. 영상만 있는 자료는 0 */
  slideCount: z.number().int().min(0).max(500),
  /** 다운로드 파일 이름(확장자 제외). 없으면 title */
  downloadName: z.string().optional(),
  /** 올라온 다운로드 파일 */
  downloads: z.array(z.enum(['pdf', 'pptx'])),
  /** 영상(video.mp4, 세로 720p 이하 권장)이 올라온 자료 */
  hasVideo: z.boolean().optional(),
  /** 영상 제목 표시 (예: 강사 소개 영상). 없으면 '영상' */
  videoLabel: z.string().optional(),
  /** 포럼 일자 1~3 (12/8~12/10). 없으면 '기타' */
  day: z.number().int().min(1).max(3).optional(),
  /** 일정표 세션 id (forumSchedule.ts). 없으면 해당 일자의 '기타' */
  session: z.string().optional(),
  /** 같은 세션 안의 정렬용 (작은 숫자가 위). 일자·세션이 없으면 큰 숫자가 위 */
  order: z.number().optional(),
  createdAt: z.string().optional(),
})
export type LectureMeta = z.infer<typeof lectureMetaSchema>
export type Lecture = LectureMeta & { slug: string }

/** 슬라이드 파일명: s01.jpg … (100장 넘으면 s100.jpg) */
export const lectureSlideName = (n: number) => `s${String(n).padStart(2, '0')}.jpg`

/** 카드·미리보기 이미지: 슬라이드가 있으면 첫 장, 영상만 있으면 poster.jpg */
export const lectureThumbName = (lecture: { slideCount: number }) =>
  lecture.slideCount > 0 ? lectureSlideName(1) : 'poster.jpg'

export const lectureFileUrl = (slug: string, name: string) => `/api/forum2026/lecture/${slug}/${name}`
export const lecturePageUrl = (slug: string) => `/forum2026/lecture/${slug}`
