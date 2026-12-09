'use client'

import { useEffect, useRef } from 'react'
import { FT_MARKUP } from './_ft/markup'
import { mountStage } from './_ft/stage'
import { mountCoin } from './_ft/coin'
import './_ft/ft-dashboard.css'

/**
 * 파운데이션 달란트(FT) 모의 시세·차트 게임 (디자이너 원본 dashboard.html의 첫 화면).
 * 마크업은 서버에서 그대로 내보내 첫 화면부터 보이게 하고, 붙은 뒤에는 원본 스크립트가 id로 DOM을 직접 움직인다.
 * 그래서 React는 이 안쪽을 다시 그리지 않는다.
 */
export function FtDashboard() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const stops = [mountStage(root), mountCoin(root)]
    return () => {
      stops.reverse().forEach((stop) => stop())
      // 개발 모드에서 붙였다 뗐다 다시 붙일 때 처음 마크업에서 다시 시작하도록 되돌린다
      root.innerHTML = FT_MARKUP
    }
  }, [])

  return <div ref={ref} className="ftdash" dangerouslySetInnerHTML={{ __html: FT_MARKUP }} />
}
