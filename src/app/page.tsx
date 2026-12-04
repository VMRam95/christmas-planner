'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Art } from '@/components/ui/art'

export default function HomePage() {
  const router = useRouter()
  const { login, isLoading, error, isAuthenticated } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (isAuthenticated) router.replace('/dashboard')
  }, [isAuthenticated, router])
  return (
    <main className="login-layout">
      <section className="login-story" aria-label="Bienvenido a Christmas Planner">
        <Link href="/" className="brand relative z-[1] !text-[#f7f5ef]"><Art name="app-icon-mark" size={36} /><span className="brand-name">Christmas Planner</span></Link>
        <div className="relative z-[1]">
          <p className="eyebrow text-[#e2c991]">Menos prisas. Más ilusión.</p>
          <h1>Los mejores regalos empiezan con <em>un poco de magia.</em></h1>
          <p className="lede">Una carta para cada persona, un lugar para organizarlo todo y la sorpresa siempre a salvo.</p>
        </div>
        <p className="relative z-[1] hidden text-sm text-[#d0ded2] md:block">Hecho para compartir la ilusión en familia.</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/regalo.webp" alt="" className="login-art" width={256} height={256} />
      </section>
      <section className="login-form-panel">
        <div className="w-full max-w-sm">
          <p className="eyebrow text-christmas-green">Tu Navidad, en un solo lugar</p>
          <h2 className="mb-1 mt-2 font-display text-3xl font-semibold tracking-tight text-christmas-green-dark">Qué alegría verte.</h2>
          <p className="text-muted mb-5">Entra para preparar algo especial.</p>
          <form onSubmit={async (e) => { e.preventDefault(); await login(email.trim(), password) }} className="space-y-4">
            <Input label="Email" type="email" autoComplete="username" placeholder="tu@email.com" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} disabled={isLoading} />
            <div>
              <div className="relative"><Input label="Contraseña" type={visible ? 'text' : 'password'} autoComplete="current-password" required maxLength={128} value={password} onChange={e => setPassword(e.target.value)} disabled={isLoading} className="pr-20" /><button type="button" className="absolute right-3 bottom-1 min-h-11 text-xs font-medium text-christmas-green" onClick={() => setVisible(!visible)} aria-pressed={visible}>{visible ? 'Ocultar' : 'Mostrar'}</button></div>
              <Link href="/forgot-password" className="ml-auto flex min-h-11 w-fit items-center text-sm text-christmas-green">Crear o recuperar contraseña</Link>
            </div>
            {error && <p role="alert" className="form-alert">{error}</p>}
            <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>Entrar en mi Navidad </Button>
          </form>
          <p className="mt-5 flex items-start justify-center gap-2 text-center text-xs text-muted"><Art name="secreto" size={22} className="shrink-0" /><span>Acceso privado para la familia. Tu carta es tuya y las sorpresas se quedan en secreto.</span></p>
          <div className="mt-3 flex justify-center gap-5 text-sm"><Link href="/help" className="inline-flex min-h-11 items-center text-christmas-green">Manual de usuario</Link><Link href="/help#novedades" className="inline-flex min-h-11 items-center text-christmas-green">Novedades</Link></div>
        </div>
      </section>
    </main>
  )
}
