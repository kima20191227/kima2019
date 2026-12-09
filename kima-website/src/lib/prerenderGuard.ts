// 빌드 시점에 DB 에 연결할 수 없는 환경(예: Cloudflare Pages 빌드)에서 DB 를 읽는 캐시 페이지를 안전하게 처리한다.
//
// 배경: 홈·디렉토리·스토리 목록은 revalidate 로 캐시되는 페이지라 빌드 때 미리 만들어지는데(prerender),
//       그때 DB 에 연결할 수 없으면 쿼리 오류로 빌드가 실패하거나 빈 데이터로 굳어 버린다.
// 해결: 빌드 중 DB 연결을 한 번 시험해 보고, 안 되면 이 페이지를 "요청 때 만드는 페이지"로 돌린다.
//       - Vercel(DB 연결 가능): 이전처럼 미리 만들고 revalidate 캐시를 쓴다.
//       - Cloudflare 빌드(DB 연결 불가): 요청 때마다 만든다(캐시 없음 — 이 배포는 원래 ISR 캐시가 dummy 라 차이 없음).
// 사용: DB 를 읽는 캐시 페이지(revalidate 가 걸린 페이지) 컴포넌트 맨 앞에서 `await ensureDbOrDynamic()` 호출.
import { connection } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function ensureDbOrDynamic() {
  // 런타임(요청 처리 중)에는 아무것도 하지 않는다. 빌드(prerender) 중에만 시험한다.
  if (process.env.NEXT_PHASE !== 'phase-production-build') return
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch {
    // 이 페이지를 빌드 때 만들지 않고 요청 때 만들도록 표시한다 (던져지는 신호는 Next 가 처리)
    await connection()
  }
}
