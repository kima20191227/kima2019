// 포럼 자료실 — 서버 전용 (비공개 버킷 읽기). 브라우저 코드에서 import 금지.
import { createAdminClient } from '@/lib/supabase'
import {
  LECTURE_BUCKET,
  LECTURE_SLUG_PATTERN,
  lectureMetaSchema,
  type Lecture,
} from '@/lib/forumLecture'

/** 자료 하나의 meta.json 읽기. 없거나 형식이 틀리면 null */
export async function getLecture(slug: string): Promise<Lecture | null> {
  if (!LECTURE_SLUG_PATTERN.test(slug)) return null
  const { data, error } = await createAdminClient().storage.from(LECTURE_BUCKET).download(`${slug}/meta.json`)
  if (error || !data) return null
  try {
    const parsed = lectureMetaSchema.safeParse(JSON.parse(await data.text()))
    return parsed.success ? { ...parsed.data, slug } : null
  } catch {
    return null
  }
}

/** 올라온 자료 전체 (order 큰 순 → 최근 등록 순). 일정별로 묶는 건 호출하는 쪽에서 한다. */
export async function listLectures(): Promise<Lecture[]> {
  const { data, error } = await createAdminClient().storage.from(LECTURE_BUCKET).list('', { limit: 200 })
  if (error || !data) return []
  // 폴더는 id 가 null 인 항목으로 내려온다
  const slugs = data.filter((e) => e.id === null && LECTURE_SLUG_PATTERN.test(e.name)).map((e) => e.name)
  const found = await Promise.all(slugs.map(getLecture))
  return found
    .filter((l): l is Lecture => l !== null)
    .sort((a, b) => (b.order ?? 0) - (a.order ?? 0) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
}
