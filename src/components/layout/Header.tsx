'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { Onboarding } from '@/components/onboarding/Onboarding'
import { SizesGate } from '@/components/account/SizesForm'
import { PullToRefresh } from './PullToRefresh'
import { hasSizes } from '@/lib/validation'
import { MemberAvatar } from '@/components/ui/member-avatar'
import { Art, type ArtName } from '@/components/ui/art'

export const ADMIN_EMAIL = 'victor.95.manuel@gmail.com'
const links: { href: string; label: string; short?: string; art: ArtName; tour: string }[] = [
  { href: '/dashboard', label: 'Familia', art: 'nav-familia', tour: 'familia' },
  { href: '/my-wishes', label: 'Mi carta', art: 'nav-carta', tour: 'carta' },
  { href: '/amigo-invisible', label: 'Amigo invisible', short: 'Amigo', art: 'nav-amigo', tour: 'amigo' },
  { href: '/settings', label: 'Mi cuenta', art: 'nav-cuenta', tour: 'cuenta' },
  { href: '/help', label: 'Ayuda', art: 'nav-ayuda', tour: 'ayuda' },
]

export function Header() {
  const path = usePathname()
  const { user, isAuthenticated, logout, checkSession } = useAuth()
  const isActive = (href: string) => path === href || (href === '/dashboard' && path.startsWith('/family/'))
  const nav = user?.email === ADMIN_EMAIL ? [...links, { href: '/admin', label: 'Admin', art: 'nav-admin' as const, tour: 'admin' }] : links
  return <>
    <a href="#main-content" className="skip-link">Saltar al contenido</a>
    <header className="app-header">
      <div className="app-header-inner mx-auto max-w-6xl px-3 sm:px-5">
        <Link href={isAuthenticated ? '/dashboard' : '/'} className="brand" aria-label="Christmas Planner, inicio">
          <Art name="app-icon-mark" size={34} />
          <span className="brand-name">Christmas Planner</span>
        </Link>
        {isAuthenticated && <nav aria-label="Principal" className="desk-nav">
          {nav.map(link => <Link key={link.href} href={link.href} data-tour={link.tour} aria-current={isActive(link.href) ? 'page' : undefined}><Art name={link.art} size={24} />{link.short ? <><span className="xl:hidden">{link.short}</span><span className="hidden xl:inline">{link.label}</span></> : link.label}</Link>)}
        </nav>}
        <div className="flex items-center gap-1">
          {isAuthenticated && user ? <>
            <NotificationBell />
            <Link href="/settings" className="avatar-btn xl:pr-3" aria-label={`Mi cuenta, ${user.name}`} data-tour="avatar">
              <MemberAvatar name={user.name} avatarUrl={user.avatar_url} size="xs" />
              <span className="hidden max-w-32 truncate xl:inline">{user.name}</span>
            </Link>
            <button onClick={logout} className="hidden min-h-11 rounded-full px-3 text-sm font-semibold text-muted hover:bg-[var(--green-tint)] lg:block">Salir</button>
          </> : <Link href="/" className="min-h-11 content-center rounded-full px-4 text-sm font-semibold text-christmas-green">Acceder</Link>}
        </div>
      </div>
    </header>
    {isAuthenticated && <nav aria-label="Navegación móvil" className="tabbar">
      {nav.map(link => <Link key={link.href} href={link.href} data-tour={link.tour} aria-current={isActive(link.href) ? 'page' : undefined}><Art name={link.art} size={30} />{link.short ?? link.label}</Link>)}
    </nav>}
    <PullToRefresh />
    {user && (hasSizes(user) ? <Onboarding /> : <SizesGate user={user} refresh={checkSession} logout={logout} />)}
  </>
}

/** Screen title with optional back button and help shortcut. */
export function PageHeader({ title, subtitle, back, help, children }: { title: string; subtitle?: React.ReactNode; back?: string; help?: string; children?: React.ReactNode }) {
  return (
    <div className="page-head">
      {back && <Link href={back} className="back-btn" aria-label="Volver">
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M13.5 4.5L7 11l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Link>}
      <div className="min-w-0 flex-1">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
      {help && <Link href={help} className="help-chip" aria-label="Guía de esta pantalla"><Art name="ayuda" size={26} /></Link>}
    </div>
  )
}
