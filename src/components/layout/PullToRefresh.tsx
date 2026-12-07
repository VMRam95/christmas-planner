'use client'

import { useEffect, useState } from 'react'

const THRESHOLD = 70
const MAX = 110

/**
 * Pull down from the top of the page and release to reload it. Installed apps have no native
 * pull to refresh, so the browser's own gesture is disabled (globals.css) and this one is used everywhere.
 */
export function PullToRefresh() {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let startY: number | null = null
    let distance = 0
    const reset = () => { startY = null; distance = 0; setPull(0) }
    const start = (e: TouchEvent) => {
      const target = e.target instanceof Element ? e.target : null
      const blocked = !!target?.closest('input, textarea, select, [contenteditable]') || !!document.querySelector('[aria-modal="true"]')
      startY = !blocked && e.touches.length === 1 && window.scrollY <= 0 ? e.touches[0].clientY : null
      distance = 0
    }
    const move = (e: TouchEvent) => {
      if (startY === null) return
      if (window.scrollY > 0 || e.touches.length !== 1) { reset(); return }
      distance = Math.min(Math.max(0, e.touches[0].clientY - startY) * 0.5, MAX)
      setPull(distance)
    }
    const end = () => {
      if (startY !== null && distance >= THRESHOLD) { setRefreshing(true); setPull(THRESHOLD); window.location.reload(); return }
      reset()
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', end)
    window.addEventListener('touchcancel', reset)
    return () => {
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', end)
      window.removeEventListener('touchcancel', reset)
    }
  }, [])

  const ready = refreshing || pull >= THRESHOLD
  return (
    <div className="ptr" style={{ transform: `translate(-50%, ${pull - 56}px)`, opacity: pull > 8 ? 1 : 0 }} aria-hidden={pull === 0 && !refreshing}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className={refreshing ? 'ptr-spin' : undefined} style={refreshing ? undefined : { transform: `rotate(${pull * 3}deg)` }}>
        <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span role="status">{refreshing ? 'Actualizando…' : ready ? 'Suelta para actualizar' : pull > 8 ? 'Desliza para actualizar' : ''}</span>
    </div>
  )
}
