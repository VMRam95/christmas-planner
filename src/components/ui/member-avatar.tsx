'use client'

import { useState } from 'react'
import { cn, getInitials, getAvatarColor } from '@/lib/utils'

const sizes = { xs: 32, sm: 40, md: 48, lg: 64, xl: 96 } as const

/** Profile photo with initials fallback. Decorative: the name is always shown next to it. */
export function MemberAvatar({ name, avatarUrl, size = 'md', className }: { name: string; avatarUrl?: string | null; size?: keyof typeof sizes; className?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const px = sizes[size]
  const showImage = !!avatarUrl && failedUrl !== avatarUrl
  return (
    <span
      aria-hidden="true"
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white', !showImage && getAvatarColor(name), className)}
      style={{ width: px, height: px, fontSize: px * 0.36 }}
    >
      {showImage
        // eslint-disable-next-line @next/next/no-img-element -- remote Supabase photo, cached by the service worker
        ? <img src={avatarUrl} alt="" width={px} height={px} decoding="async" className="h-full w-full object-cover" onError={() => setFailedUrl(avatarUrl)} />
        : getInitials(name)}
    </span>
  )
}
