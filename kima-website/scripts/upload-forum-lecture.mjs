// 포럼 자료를 비공개 Supabase 버킷(forum-lectures/<slug>/)에 올린다.
//
// ⚠ 운영 Supabase에 실제로 파일을 쓰는 스크립트다. 발표자 공개 허락이 난 자료만 올릴 것.
//
// 순서:
//   1) node scripts/build-forum-lecture.mjs <slug> <원본.pptx|pdf>   (변환, 로컬)
//   2) .forum-lecture-build/<slug>/meta.json 의 title·subtitle·speaker 확인
//   3) node --env-file=.env.local scripts/upload-forum-lecture.mjs <slug>   (업로드)
// 올리면 /forum2026/lecture 목록에 자동으로 나타난다. 코드 수정·배포 불필요.
// 같은 slug 로 다시 올리면 덮어쓴다 (자료 수정본 교체용).
//
// meta.json 항목: title(필수) · subtitle · speaker · downloadName(다운로드 파일명, 기본 title) ·
//                order(목록 정렬, 큰 숫자가 위). slideCount·downloads·createdAt 은 자동으로 채운다.
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const BUCKET = 'forum-lectures'
const slug = process.argv[2]
if (!slug || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(slug)) {
  throw new Error('사용: node --env-file=.env.local scripts/upload-forum-lecture.mjs <slug> [폴더]')
}
const dir = process.argv[3] ?? path.join('.forum-lecture-build', slug)

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.')
const supabase = createClient(url, key, { auth: { persistSession: false } })

const TYPES = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}

const all = await readdir(dir)
const slides = all.filter((f) => /^s\d{2,3}\.jpg$/.test(f)).sort()
const downloads = ['pdf', 'pptx'].filter((e) => all.includes(`lecture.${e}`))
// 영상: video.mp4 (+ 목록용 poster.jpg). 영상만 있는 자료는 슬라이드가 없어도 된다.
const hasVideo = all.includes('video.mp4')
if (slides.length === 0 && !hasVideo) throw new Error(`${dir} 에 슬라이드(s01.jpg …) 또는 video.mp4 가 없습니다.`)
if (hasVideo && !all.includes('poster.jpg')) throw new Error('video.mp4 가 있으면 poster.jpg(목록 미리보기)도 필요합니다.')

const base = JSON.parse(await readFile(path.join(dir, 'meta.json'), 'utf8'))
if (!base.title) throw new Error('meta.json 에 title 이 필요합니다.')
const meta0 = { ...base, slideCount: slides.length, downloads, ...(hasVideo ? { hasVideo: true } : {}), createdAt: base.createdAt ?? new Date().toISOString() }

// 버킷은 반드시 비공개(public: false)여야 한다.
const { data: buckets, error: listErr } = await supabase.storage.listBuckets()
if (listErr) throw listErr
const existing = buckets.find((b) => b.name === BUCKET)
if (!existing) {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: false })
  if (error) throw error
  console.log(`버킷 생성(비공개): ${BUCKET}`)
} else if (existing.public) {
  throw new Error(`${BUCKET} 버킷이 공개로 되어 있습니다. 비공개로 바꾼 뒤 다시 실행하세요.`)
}

// 용량이 큰 다운로드(Supabase 업로드 한도)는 실패해도 나머지는 계속 올린다. 영상·슬라이드는 필수.
const MAX_OPTIONAL = Number(process.env.MAX_DOWNLOAD_MB ?? 50) * 1024 * 1024
const files = [...slides, ...(hasVideo ? ['poster.jpg', 'video.mp4'] : []), ...downloads.map((e) => `lecture.${e}`)]
const skipped = []
for (const f of files) {
  const body = await readFile(path.join(dir, f))
  if (f.startsWith('lecture.') && body.length > MAX_OPTIONAL) {
    console.warn(`건너뜀 ${f}: ${Math.round(body.length / 1048576)}MB (> ${MAX_OPTIONAL / 1048576}MB)`)
    skipped.push(f)
    continue
  }
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(`${slug}/${f}`, body, { contentType: TYPES[path.extname(f)], upsert: true })
  if (error) {
    if (f.startsWith('lecture.')) {
      console.warn(`건너뜀 ${f}: ${error.message}`)
      skipped.push(f)
      continue
    }
    throw new Error(`${f}: ${error.message}`)
  }
  console.log(`업로드 ${slug}/${f} (${Math.round(body.length / 1024)}KB)`)
}

const okDownloads = downloads.filter((e) => !skipped.includes(`lecture.${e}`))
const meta = { ...meta0, downloads: okDownloads }

// meta.json 은 마지막에 올린다 (목록에는 파일이 모두 올라간 자료만 나타나도록)
const { error: metaErr } = await supabase.storage
  .from(BUCKET)
  .upload(`${slug}/meta.json`, JSON.stringify(meta, null, 2), { contentType: 'application/json', upsert: true })
if (metaErr) throw new Error(`meta.json: ${metaErr.message}`)
console.log(`완료: ${slug} (${slides.length}쪽, 다운로드: ${okDownloads.join('·') || '없음'}${hasVideo ? ', 영상 있음' : ''})`)
console.log(`보기: /forum2026/lecture/${slug}`)
