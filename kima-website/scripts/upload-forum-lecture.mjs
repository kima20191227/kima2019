// 포럼 특강 자료를 비공개 Supabase 버킷(forum-lectures)에 올린다.
//
// ⚠ 운영 Supabase에 실제로 파일을 쓰는 스크립트다. 발표자 공개 허락이 난 뒤에 실행할 것.
//
// 준비: 변환 결과 폴더(기본 ./.forum-lecture-build)에 아래 파일이 있어야 한다.
//   s01.jpg ~ s37.jpg, lecture.pdf, lecture.pptx
//   (PPTX → PDF: soffice --headless --convert-to pdf, PDF → JPG: pdftoppm -jpeg -scale-to-x 1600 -scale-to-y -1)
//
// 실행: node --env-file=.env.local scripts/upload-forum-lecture.mjs [폴더]
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const BUCKET = 'forum-lectures'
const dir = process.argv[2] ?? '.forum-lecture-build'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.')

const supabase = createClient(url, key, { auth: { persistSession: false } })

const TYPES = {
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}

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

const files = (await readdir(dir)).filter((f) => /^(s\d{2}\.jpg|lecture\.pdf|lecture\.pptx)$/.test(f))
for (const f of files) {
  const body = await readFile(path.join(dir, f))
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(f, body, { contentType: TYPES[path.extname(f)], upsert: true })
  if (error) throw new Error(`${f}: ${error.message}`)
  console.log(`업로드 ${f} (${Math.round(body.length / 1024)}KB)`)
}
console.log(`완료: ${files.length}개`)
