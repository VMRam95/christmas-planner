'use client'

import { useState } from 'react'
import { Art } from '@/components/ui/art'

/** Product photo through the authenticated, cached /api/product-image proxy. The box keeps its size in every state. */
export function ProductImage({ url, title }: { url: string; title: string }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  return (
    <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white sm:h-24 sm:w-24">
      {!loaded && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[var(--surface-2)] text-center text-[11px] text-muted" role="img" aria-label={failed ? 'Sin imagen del producto' : 'Cargando imagen del producto'}>
          {failed ? <Art name="regalo" size={34} /> : <span className="spinner spinner-sm" aria-hidden="true" />}
          {failed ? 'Sin imagen' : 'Cargando foto'}
        </span>
      )}
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element -- authenticated proxy; next/image cannot forward the session
        <img
          src={`/api/product-image?url=${encodeURIComponent(url)}&v=2`}
          alt={title}
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 h-full w-full object-contain p-1.5 transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onError={() => setFailed(true)}
          onLoad={() => setLoaded(true)}
        />
      )}
    </div>
  )
}
