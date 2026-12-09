'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { lectureFileUrl, lectureSlideName } from '@/lib/forumLecture'

const slideUrl = (slug: string, n: number) => lectureFileUrl(slug, lectureSlideName(n))

export function LectureViewer({ slug, slideCount }: { slug: string; slideCount: number }) {
  const LECTURE_SLIDE_COUNT = slideCount
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const touchX = useRef<number | null>(null)
  const last = LECTURE_SLIDE_COUNT - 1

  const go = useCallback((i: number) => {
    setFailed(false)
    setIndex(Math.max(0, Math.min(last, i)))
  }, [last])

  // 주소 해시(#3)로 바로 가기 / 공유
  useEffect(() => {
    const m = /^#(\d+)$/.exec(window.location.hash)
    if (m) go(parseInt(m[1], 10) - 1)
  }, [go])
  useEffect(() => {
    window.history.replaceState(null, '', `#${index + 1}`)
    // 다음 장 미리 읽기
    for (const k of [index + 1, index + 2]) {
      if (k <= last) new Image().src = slideUrl(slug, k + 1)
    }
  }, [index, last, slug])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(index + 1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(index - 1)
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(last)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index, last])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void box.current?.requestFullscreen?.()
  }

  const btn =
    'px-3 py-2 rounded-lg text-sm font-medium border border-gray-200 bg-white text-[#1B3A6B] hover:bg-blue-50 disabled:opacity-40 disabled:hover:bg-white'

  return (
    <div ref={box} className="bg-[#1B3A6B] rounded-xl p-3 sm:p-4 fullscreen:flex fullscreen:flex-col fullscreen:justify-center fullscreen:rounded-none">
      <div
        className="relative aspect-video w-full bg-white rounded-lg overflow-hidden select-none"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1))
        }}
      >
        {failed ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-gray-500 px-4 text-center">
            슬라이드를 불러오지 못했습니다. 로그인 상태를 확인하고 새로고침해 주세요.
          </p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- 로그인 확인 후 서명 주소로 넘어가는 비공개 이미지라 next/image 최적화를 쓰지 않는다
          <img
            key={index}
            src={slideUrl(slug, index + 1)}
            alt={`특강 슬라이드 ${index + 1} / ${LECTURE_SLIDE_COUNT}`}
            className="w-full h-full object-contain"
            draggable={false}
            onError={() => setFailed(true)}
          />
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button type="button" className={btn} onClick={() => go(index - 1)} disabled={index === 0} aria-label="이전 슬라이드">
          ‹ 이전
        </button>
        <div className="flex items-center gap-2 text-white text-sm">
          <label className="sr-only" htmlFor="lecture-page">슬라이드 번호</label>
          <input
            id="lecture-page"
            type="number"
            min={1}
            max={LECTURE_SLIDE_COUNT}
            value={index + 1}
            onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) go(n - 1) }}
            className="w-14 rounded-md px-2 py-1 text-center text-[#1A1A1A]"
          />
          <span>/ {LECTURE_SLIDE_COUNT}</span>
          <button type="button" className={`${btn} hidden sm:inline-block`} onClick={toggleFullscreen}>전체화면</button>
        </div>
        <button type="button" className={btn} onClick={() => go(index + 1)} disabled={index === last} aria-label="다음 슬라이드">
          다음 ›
        </button>
      </div>
    </div>
  )
}
