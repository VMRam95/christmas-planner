'use client'

import { useEffect, type ReactNode } from 'react'
import { AuthProvider } from '@/hooks/useAuth'
import { ToastProvider } from '@/components/ui/toast'
import { registerServiceWorker } from '@/lib/pwa'

export function Providers({ children }: { children: ReactNode }) {
  useEffect(registerServiceWorker, [])
  return <ToastProvider><AuthProvider>{children}</AuthProvider></ToastProvider>
}
