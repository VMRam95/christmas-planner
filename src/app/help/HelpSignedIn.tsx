'use client'

import { useAuth } from '@/hooks/useAuth'
import { HelpActions } from '@/components/onboarding/Onboarding'

export function HelpSignedIn() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <HelpActions /> : null
}
