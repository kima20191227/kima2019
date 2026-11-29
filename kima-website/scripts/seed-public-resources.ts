// 공개 자료(section=PUBLIC)에 이주민 사역용 외부 링크 자료를 일괄 등록한다.
// - 같은 driveUrl이 이미 있으면 건너뛰므로 여러 번 실행해도 중복되지 않는다.
// - 카테고리는 slug(언어: vietnam 등 / 대상: worker, student, marriage)로 찾는다.
// - 링크는 모두 실제 페이지를 확인한 것만 넣었다. 새 자료는 아래 배열에 추가한다.
// 실행: npx tsx --env-file=.env.local scripts/seed-public-resources.ts
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 1 }),
})

type Item = { slug: string; title: string; description: string; url: string; files?: string[] }

const LANG: Record<string, string> = {
  vietnam: '베트남어', nepal: '네팔어', mongolia: '몽골어', indonesia: '인도네시아어',
  philippines: '필리핀어(타갈로그)', russia: '러시아어', china: '중국어', thailand: '태국어',
}

const items: Item[] = []

// 1) 예수 영화 (Jesus Film Project)
const JF = 'https://www.jesusfilm.org/watch/jesus.html/'
const film: [string, string][] = [
  ['thailand', 'thai'], ['philippines', 'tagalog'], ['russia', 'russian'], ['china', 'mandarin-china'],
  ['vietnam', 'vietnamese'], ['nepal', 'nepali'], ['mongolia', 'mongolian-halh'], ['indonesia', 'indonesian-yesus'],
]
for (const [slug, p] of film) items.push({
  slug, url: `${JF}${p}.html`,
  title: `[${LANG[slug]}] 예수 영화 (JESUS Film) 시청`,
  description: `${LANG[slug]}로 제작된 예수 영화(누가복음 기반)를 온라인으로 시청·다운로드할 수 있는 Jesus Film Project 공식 페이지입니다. 복음 전달용. 외부 링크.`,
})

// 2) 5fish 복음 음성·영상·찬양 (Global Recordings Network)
const fish: [string, string][] = [
  ['indonesia', 'https://fivefish.org/kr/35?language=Bahasa%20Indonesia'],
  ['philippines', 'https://fivefish.org/kr/71?language=Tagalog'],
  ['russia', 'https://fivefish.org/kr/49?language=Russian'],
  ['china', 'https://fivefish.org/kr/37?language=Mandarin'],
  ['vietnam', 'https://fivefish.org/kr/4568?language=Vietnamese'],
  ['thailand', 'https://fivefish.org/th'],
  ['mongolia', 'https://fivefish.org/mn/292?language=Mongolian%2C%20Halh'],
  ['nepal', 'https://fivefish.org/np'],
]
for (const [slug, url] of fish) items.push({
  slug, url,
  title: `[${LANG[slug]}] 5fish 복음 음성·영상·찬양 모음`,
  description: `Global Recordings Network의 5fish에서 ${LANG[slug]}로 된 복음 음성·영상, 성경 이야기, 찬양 자료를 모아 볼 수 있는 페이지입니다. 일부 항목은 외부 사이트(유튜브 등)로 연결됩니다. 외부 링크.`,
})

// 3) 4영리 (GodTools) — 웹사이트에서 확인된 언어만
const laws: [string, string, string][] = [
  ['china', 'zh', '四个属灵原则'], ['vietnam', 'vi', 'Bốn Định Luật Thuộc Linh'], ['indonesia', 'id', 'Empat Hukum Rohani'],
]
for (const [slug, code, name] of laws) items.push({
  slug, url: `https://godtoolsapp.com/${code}/tools/four-spiritual-laws/`,
  title: `[${LANG[slug]}] 4영리 (${name})`,
  description: `GodTools의 ${LANG[slug]} 4영리(Four Spiritual Laws) 소개 페이지입니다. 복음 전달 도구로 사용할 수 있습니다. 외부 링크.`,
})

// 4) 성경 읽기·듣기 (Wordproject) — 성경 공부·제자훈련 기초
const WP = 'https://www.wordproject.org/bibles/'
const bibles: [string, string, string, string?][] = [
  ['thailand', '태국어', 'ti', 'audio/18_thai'],
  ['indonesia', '인도네시아어', 'id_tb', 'audio/14_indonesian'],
  ['philippines', '필리핀어(타갈로그)', 'tl', 'audio/46_tagalog'],
  ['russia', '러시아어', 'ru', 'audio/08_russian'],
  ['china', '중국어(간체)', 'gb', 'audio/04_chinese'],
  ['mongolia', '몽골어', 'mn'],
  ['nepal', '네팔어', 'ne'],
  ['vietnam', '베트남어', 'vt', 'audio/19_vietnamese'],
]
for (const [slug, name, code, audio] of bibles) items.push({
  slug, url: `${WP}${code}/index.htm`,
  title: `[${name}] 성경 읽기${audio ? '·듣기' : ''} (Wordproject)`,
  description: `Wordproject에서 ${name} 성경을 온라인으로 읽을 수 있습니다.${audio ? ' 오디오 성경(책별 재생·내려받기)도 제공됩니다.' : ' (오디오 성경은 확인되지 않음)'} 성경 공부·제자훈련 기초 자료. 외부 링크.`,
  files: audio ? [`${WP}${audio}/index.htm`] : [],
})

// 5) Ligonier 신앙 교육·제자훈련 (개혁주의 성향 — 설명에 명시)
const lig: [string, string][] = [
  ['vietnam', 'https://vi.ligonier.org/'], ['russia', 'https://ru.ligonier.org'],
  ['indonesia', 'https://id.ligonier.org/'], ['china', 'https://zh.ligonier.org/'],
]
for (const [slug, url] of lig) items.push({
  slug, url,
  title: `[${LANG[slug]}] Ligonier 신앙 교육·제자훈련 자료 사이트`,
  description: `Ligonier Ministries의 ${LANG[slug]} 사이트로, 성경 교육·제자훈련용 신학 자료를 무료로 제공한다고 안내합니다. 개혁주의 신학 성향의 자료이므로 교단·교회 방향에 맞는지 확인 후 활용하세요. 외부 링크.`,
})

// 6) 대상별 (결혼이민자·유학생·이주노동자)
items.push(
  { slug: 'marriage', url: 'https://www.liveinkorea.kr/',
    title: '다문화가족지원포털 다누리 (13개 언어)',
    description: '다문화가족을 위한 한국 생활 정보·정책·상담(다누리콜센터 1577-1366) 안내 포털입니다. 한국어, 영어, 중국어, 베트남어, 필리핀어, 러시아어, 태국어, 몽골어, 네팔어 등 13개 언어를 지원합니다. 외부 링크.' },
  { slug: 'student', url: 'https://www.studyinkorea.go.kr/',
    title: '한국유학종합시스템 Study in Korea (30개 언어)',
    description: '국립국제교육원이 운영하는 유학생 대상 대학·장학금 검색, 한국 생활·취업 안내 사이트입니다. 네팔어, 러시아어, 몽골어, 베트남어, 인도네시아어, 중국어, 태국어, 필리핀어 등 30개 언어를 지원합니다. 외부 링크.' },
  { slug: 'worker', url: 'https://ai.moel.go.kr/',
    title: '고용노동부 AI 노동법 상담 (34개 언어, 24시간)',
    description: '고용노동부가 운영하는 AI 노동법 상담입니다. 임금·근로시간·퇴직금 등 노동법 질문에 답하며 베트남어, 네팔어, 몽골어, 태국어, 인도네시아어, 필리핀어, 러시아어, 중국어 등 34개 언어를 지원합니다. 이주노동자 상담 시 안내용. 대표전화 1350. 외부 링크.' },
)

async function main() {
  const cats = await prisma.category.findMany({ select: { id: true, slug: true } })
  let added = 0
  let skipped = 0
  for (const it of items) {
    if (await prisma.resource.findFirst({ where: { driveUrl: it.url } })) { skipped++; continue }
    const categoryId = cats.find((c) => c.slug === it.slug)?.id
    if (!categoryId) throw new Error(`카테고리를 찾을 수 없습니다: ${it.slug}`)
    await prisma.resource.create({
      data: {
        title: it.title, description: it.description, driveUrl: it.url,
        fileUrls: it.files ?? [], fileType: null,
        section: 'PUBLIC', accessLevel: 'PUBLIC', categoryId, uploadedById: null,
      },
    })
    added++
  }
  console.log({ added, skipped, publicTotal: await prisma.resource.count({ where: { section: 'PUBLIC' } }) })
}

main().finally(() => prisma.$disconnect())
