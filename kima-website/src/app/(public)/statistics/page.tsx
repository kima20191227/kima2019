import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { ensureDbOrDynamic } from '@/lib/prerenderGuard'
import { countOrgsByRegion } from '@/lib/stats'
import { StatisticsClient } from '@/components/statistics/StatisticsClient'

export const revalidate = 3600 // 통계 자체는 월·연 단위로만 바뀐다. 단체 수는 단체 변경 시 revalidateDirectory 로 즉시 갱신.

export const metadata: Metadata = {
  title: '이주민 통계',
  description:
    '법무부 체류외국인 월간 통계, 행정안전부 지역별 외국인주민 현황, 교육부 이주배경 학생·유학생 통계를 한곳에서 보고 KIMA 회원단체 분포와 겹쳐 봅니다.',
}

export default async function StatisticsPage() {
  await ensureDbOrDynamic()
  const orgs = await prisma.organization
    .findMany({ where: { isPublic: true }, select: { address: true } })
    .catch(() => [])
  const counts = countOrgsByRegion(orgs.map((o) => o.address))

  return (
    <div className="bg-[#F8F9FA]">
      <section className="bg-[#1B3A6B] text-white">
        <div className="max-w-6xl mx-auto px-4 py-10 md:py-14">
          <p className="text-[#C8922A] text-sm font-semibold tracking-wide">DATA</p>
          <h1 className="text-2xl md:text-4xl font-bold mt-1">이주민 통계</h1>
          <p className="mt-3 text-sm md:text-base text-white/80 leading-relaxed max-w-2xl">
            공공기관이 발표한 이주민 통계를 사역 현장에서 쓰기 좋게 모았습니다. 내 사역 지역의 이주민 현황과
            KIMA 회원단체 분포를 함께 확인해 보세요.
          </p>
        </div>
      </section>
      <StatisticsClient orgCounts={counts} />
    </div>
  )
}
