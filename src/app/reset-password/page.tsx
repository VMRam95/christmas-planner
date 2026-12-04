'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PasswordFields } from '@/components/account/PasswordFields'
import { passwordError } from '@/lib/validation'
import { Button } from '@/components/ui/button'
import { Art } from '@/components/ui/art'
export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('')
  return <main className="flex min-h-svh items-center justify-center px-5 py-10"><div className="surface w-full max-w-md p-6 sm:p-8"><Link href="/" className="brand mb-6"><Art name="app-icon-mark" size={32} /><span className="brand-name">Christmas Planner</span></Link><Art name="secreto" size={80} className="mb-2" /><p className="eyebrow text-christmas-green">Un nuevo comienzo</p><h1 className="mb-4 mt-2 font-display text-3xl font-semibold tracking-tight text-christmas-green-dark">Elige tu contraseña.</h1><p className="text-sm text-muted mb-6">Elige una contraseña única para tu cuenta. El enlace de recuperación debe estar verificado y tiene una duración limitada.</p><form className="space-y-5" onSubmit={async e => { e.preventDefault(); setError(''); if (passwordError(password)) { setError(passwordError(password)!); return } if (password !== confirmation) { setError('Las contraseñas no coinciden.'); return } setBusy(true); try { const data = await fetch('/api/auth/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }).then(r => r.json()); if (!data.success) throw new Error(data.error); router.replace('/dashboard') } catch(e) { setError(e instanceof Error ? e.message : 'No se pudo actualizar la contraseña.') } finally { setBusy(false) } }}><PasswordFields password={password} confirmation={confirmation} onPasswordChange={value => { setPassword(value); setError('') }} onConfirmationChange={value => { setConfirmation(value); setError('') }} disabled={busy}/>{error && <p role="alert" className="form-alert">{error}</p>}<Button className="w-full" isLoading={busy} disabled={!!passwordError(password) || password !== confirmation}>Guardar contraseña</Button></form><Link href="/forgot-password" className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-christmas-green">Solicitar otro enlace</Link></div></main>
}
