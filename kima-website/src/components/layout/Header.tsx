import Image from 'next/image'
import Link from 'next/link'
import { HeaderClient } from './HeaderClient'

// 서버에서 세션을 읽지 않는다(auth() 호출 시 모든 페이지가 동적 렌더링돼 캐시가 꺼짐).
// 로그인 상태는 HeaderClient 가 브라우저에서 useSession 으로 가져온다.
export function Header() {
  return (
    <header className="sticky top-0 z-[1200] bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">

          {/* Logo — 서버에서 렌더, JS 불필요 */}
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/images/kima-logo-header.webp"
              alt="KIMA 한국이주민선교연합회"
              width={200}
              height={70}
              unoptimized
              className="h-9 md:h-[4.5rem] w-auto"
              priority
            />
          </Link>

          {/* 인터랙티브 영역 (nav + auth + mobile) — 클라이언트 */}
          <HeaderClient />
        </div>
      </div>
    </header>
  )
}
