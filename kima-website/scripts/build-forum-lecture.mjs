// 포럼 자료(PPTX 또는 PDF)를 사이트용 파일로 변환한다. (로컬 작업만 — 서버에는 아무것도 올리지 않음)
//
// 사용: node scripts/build-forum-lecture.mjs <slug> <원본파일.pptx|pdf>
//   slug: 영문 소문자·숫자·하이픈 (예: song-inseon). 주소(/forum2026/lecture/<slug>)와 버킷 폴더 이름이 된다.
//
// 결과: .forum-lecture-build/<slug>/ 에 s01.jpg…, lecture.pdf(, lecture.pptx), meta.json 생성
//   → meta.json 의 title·subtitle·speaker 를 고친 뒤 upload-forum-lecture.mjs 로 올린다.
//
// 필요 프로그램: LibreOffice(PPTX→PDF; 경로는 SOFFICE 환경변수로 지정 가능), poppler 의 pdftoppm
import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, readdir, rename, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const [slug, source] = process.argv.slice(2)
if (!slug || !source || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(slug)) {
  console.error('사용: node scripts/build-forum-lecture.mjs <slug(영문소문자·숫자·하이픈)> <원본.pptx|pdf>')
  process.exit(1)
}

const ext = path.extname(source).toLowerCase()
if (!['.pptx', '.pdf'].includes(ext)) {
  console.error('PPTX 또는 PDF 파일만 변환할 수 있습니다.')
  process.exit(1)
}

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit' })
  if (r.status !== 0) throw new Error(`${cmd} 실행 실패`)
}

const out = path.join('.forum-lecture-build', slug)
await mkdir(out, { recursive: true })

let pdfPath = path.join(out, 'lecture.pdf')
if (ext === '.pptx') {
  const soffice =
    process.env.SOFFICE ??
    (process.platform === 'win32' ? 'C:\\Program Files\\LibreOffice\\program\\soffice.exe' : 'soffice')
  // 한글·괄호가 든 원본 파일명을 피하려고 임시 폴더에 영문 이름으로 복사한 뒤 변환한다
  const tmp = path.join(os.tmpdir(), `kima-lecture-${Date.now()}`)
  await mkdir(tmp, { recursive: true })
  await copyFile(source, path.join(tmp, 'lecture.pptx'))
  run(soffice, ['--headless', '--convert-to', 'pdf', '--outdir', tmp, path.join(tmp, 'lecture.pptx')])
  await copyFile(path.join(tmp, 'lecture.pdf'), pdfPath)
  await copyFile(source, path.join(out, 'lecture.pptx'))
} else {
  await copyFile(source, pdfPath)
}

// PDF → JPG (가로 1600px)
run('pdftoppm', ['-jpeg', '-jpegopt', 'quality=85', '-scale-to-x', '1600', '-scale-to-y', '-1', pdfPath, path.join(out, 'tmp')])
const pages = (await readdir(out)).filter((f) => /^tmp-\d+\.jpg$/.test(f)).sort()
for (const f of pages) {
  const n = f.match(/^tmp-(\d+)\.jpg$/)[1].padStart(2, '0') // 10쪽 미만이면 tmp-1.jpg 로 나온다
  await rename(path.join(out, f), path.join(out, `s${n}.jpg`))
}

// meta.json 은 이미 있으면 덮어쓰지 않는다 (직접 고친 제목 보존)
const metaPath = path.join(out, 'meta.json')
try {
  await access(metaPath)
} catch {
  const title = path.basename(source, ext)
  await writeFile(metaPath, JSON.stringify({ title, subtitle: '', speaker: '', order: 0 }, null, 2) + '\n', 'utf8')
}
console.log(`완료: ${pages.length}쪽 → ${out}\nmeta.json 의 title·subtitle·speaker 를 확인한 뒤 업로드하세요.`)
