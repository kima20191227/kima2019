import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 카카오 지도 JS키 - NEXT_PUBLIC_KAKAO_MAP_KEY 환경변수에서 읽음 (Cloudflare Pages 환경변수에 설정)
  env: {
    NEXT_PUBLIC_KAKAO_MAP_KEY: process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? '',
  },
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: true },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1536],
    imageSizes: [48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'drive.google.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'i.imgur.com',
      },
      {
        protocol: 'https',
        hostname: 'www.genspark.ai',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'gmfsns.org',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
      },
    ],
  },
  // 포럼 2026 책자 웹뷰어 (public/forum2026-book/ 의 정적 HTML + 페이지 JPG)
  async rewrites() {
    return [
      { source: '/forum2026/book', destination: '/forum2026-book/index.html' },
    ]
  },
  async headers() {
    return [
      {
        // 책자 페이지 이미지: 교체 시 index.html의 VER 값을 바꿔 무효화. 캐시는 1시간으로 짧게
        source: '/forum2026-book/pages/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, must-revalidate' }],
      },
      {
        // 정적 이미지: Vercel 은 public/_headers 를 읽지 않으므로 여기서 캐시 기간을 지정한다.
        // 파일명이 해시가 아니라서 교체 시 최대 1일 늦게 반영될 수 있다 (stale-while-revalidate 로 그 뒤엔 백그라운드 갱신).
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          // HSTS: 1년간 HTTPS 강제, 서브도메인 포함
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
          // CSP: frame-ancestors로 클릭재킹 방지 (X-Frame-Options보다 현대적)
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        ],
      },
      {
        // 관리자 페이지 검색엔진 수집 차단
        source: '/admin/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
};

export default nextConfig;
