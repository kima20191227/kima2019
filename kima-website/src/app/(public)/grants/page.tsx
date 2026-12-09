import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { GrantBoard } from '@/components/grants/GrantBoard'
import { formatKoreanDate, grantData, todayKst } from '@/lib/grants'

export const metadata: Metadata = {
  title: '공모사업 | KIMA',
  description: '이주민·다문화 사역 단체가 참고할 수 있는 공모사업 정보 (회원 전용)',
  // 회원 전용 자료이므로 검색에 노출하지 않는다
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function GrantsPage() {
  const session = await auth()
  if (!session?.user) {
    redirect('/auth/login?callbackUrl=/grants')
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="bg-[#1B3A6B] text-white py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <p className="text-[#C8922A] text-sm font-semibold tracking-widest uppercase mb-2">Grants</p>
          <h1 className="text-2xl font-bold">공모사업</h1>
          <p className="mt-2 text-blue-200 text-sm">이주민·다문화 사역 단체가 참고할 수 있는 공모사업을 모았습니다.</p>
          <p className="mt-3 text-xs text-blue-200/80">마지막 업데이트: {formatKoreanDate(grantData.lastUpdated)}</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10">
        <GrantBoard grants={grantData.grants} initialToday={todayKst()} />

        <div className="mt-10 space-y-2 text-xs text-gray-500 bg-white rounded-xl border border-gray-100 p-5">
          {grantData.notices.map((n) => (
            <p key={n}>※ {n}</p>
          ))}
          <p>※ 신청 전 반드시 원문 공고에서 최신 일정과 자격 요건을 확인하세요.</p>
        </div>
      </div>
    </div>
  )
}
