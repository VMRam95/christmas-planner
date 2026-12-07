'use client'

import { useEffect, useState, useRef, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { setApiData } from '@/hooks/useApi'
import { Header, PageHeader } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Art, type ArtName } from '@/components/ui/art'
import { MemberAvatar } from '@/components/ui/member-avatar'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { useToast } from '@/components/ui/toast'
import { AccountDetails } from '@/components/account/AccountDetails'
import { SizesForm, sizesKey } from '@/components/account/SizesForm'
import { openWhatsNew, startTour } from '@/components/onboarding/Onboarding'
import { currentPushSubscription, disablePush, enablePush, pushSupported, useInstallState } from '@/lib/pwa'
import type { UserPreferences } from '@/types'

function Section({ id, art, title, children }: { id?: string; art: ArtName; title: string; children: ReactNode }) {
  return (
    <section id={id} className="surface mb-4 scroll-mt-24 p-5">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-bold text-christmas-green-dark"><Art name={art} size={36} />{title}</h2>
      {children}
    </section>
  )
}

function Toggle({ label, hint, checked, disabled, onChange }: { label: string; hint: ReactNode; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--surface-2)] p-4">
      <div className="min-w-0"><p className="font-semibold">{label}</p><div className="mt-0.5 text-sm text-muted">{hint}</div></div>
      <span className="switch"><input type="checkbox" role="switch" aria-label={label} checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} /><span /></span>
    </div>
  )
}

type PushState = 'loading' | 'unsupported' | 'unavailable' | 'off' | 'on' | 'busy'

export default function SettingsPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, isAuthenticated, checkSession, logout } = useAuth()
  const { showToast } = useToast()
  const install = useInstallState()
  const [preferences, setPreferences] = useState<UserPreferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [emailAvailable, setEmailAvailable] = useState(false)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [push, setPush] = useState<PushState>('loading')
  const [pushKey, setPushKey] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview) }, [avatarPreview])
  useEffect(() => { if (!authLoading && !isAuthenticated) router.push('/') }, [authLoading, isAuthenticated, router])

  useEffect(() => {
    if (!isAuthenticated) return
    fetch('/api/settings').then(r => r.json()).then(data => {
      if (!data.success) throw new Error(data.error)
      setEmailAvailable(data.email_delivery_available === true)
      setPreferences(data.data)
      setEmailNotifications(data.data.email_notifications_enabled)
    }).catch(e => showToast(e instanceof Error && e.message ? e.message : 'Error al cargar preferencias', 'error'))
      .finally(() => setLoading(false))
  }, [isAuthenticated, showToast])

  useEffect(() => {
    if (!isAuthenticated) return
    if (!pushSupported()) { setPush('unsupported'); return }
    void (async () => {
      const subscription = await currentPushSubscription().catch(() => null)
      const query = subscription ? `?endpoint=${encodeURIComponent(subscription.endpoint)}` : ''
      const result = await fetch('/api/push' + query).then(r => r.json()).catch(() => null)
      if (!result?.success || !result.data.available || !result.data.public_key) { setPush('unavailable'); return }
      setPushKey(result.data.public_key)
      setPush(result.data.subscribed && Notification.permission === 'granted' ? 'on' : 'off')
    })()
  }, [isAuthenticated])

  // Arriving from the bell's «Configurar avisos» link.
  useEffect(() => { if (!loading && location.hash === '#avisos') document.getElementById('avisos')?.scrollIntoView() }, [loading])

  const togglePush = async (on: boolean) => {
    setPush('busy')
    try {
      if (on) await enablePush(pushKey!)
      else await disablePush()
      setPush(on ? 'on' : 'off')
      showToast(on ? 'Avisos activados en este dispositivo' : 'Avisos desactivados en este dispositivo', 'success')
    } catch (e) {
      setPush(on ? 'off' : 'on')
      showToast(e instanceof Error && e.message ? e.message : 'No se pudo cambiar el aviso', 'error')
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const data = await fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email_notifications_enabled: emailNotifications }) }).then(r => r.json())
      if (!data.success) throw new Error(data.error)
      setPreferences(data.data)
      setApiData('/api/settings', data.data)
      showToast('Preferencias guardadas correctamente', 'success')
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'Error al guardar preferencias', 'error') }
    finally { setSaving(false) }
  }

  const resetPreview = () => {
    setSelectedFile(null)
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setAvatarPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) { showToast('Tipo de archivo no permitido. Usa JPG, PNG, WebP o GIF', 'error'); return }
    if (file.size > 2 * 1024 * 1024) { showToast('El archivo es muy grande. Máximo 2 MB', 'error'); return }
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setSelectedFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleUploadAvatar = async () => {
    if (!selectedFile) return
    setUploadingAvatar(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      const upload = await fetch('/api/upload/avatar', { method: 'POST', body: formData }).then(r => r.json())
      if (!upload.success) throw new Error(upload.error || 'Error al subir imagen')
      const update = await fetch('/api/profile/avatar', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ avatar_url: upload.data.url }) }).then(r => r.json())
      if (!update.success) throw new Error(update.error || 'Error al actualizar perfil')
      showToast('Foto de perfil actualizada', 'success')
      resetPreview()
      checkSession()
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'Error al subir imagen', 'error') }
    finally { setUploadingAvatar(false) }
  }

  const handleRemoveAvatar = async () => {
    if (!user?.avatar_url) return
    setUploadingAvatar(true)
    try {
      const removal = await fetch(`/api/upload/avatar?url=${encodeURIComponent(user.avatar_url)}`, { method: 'DELETE' }).then(r => r.json())
      if (!removal.success) throw new Error(removal.error || 'No se pudo eliminar la foto')
      const data = await fetch('/api/profile/avatar', { method: 'DELETE' }).then(r => r.json())
      if (!data.success) throw new Error(data.error || 'Error al eliminar foto')
      showToast('Foto de perfil eliminada', 'success')
      checkSession()
    } catch (e) { showToast(e instanceof Error && e.message ? e.message : 'Error al eliminar foto', 'error') }
    finally { setUploadingAvatar(false) }
  }

  if (authLoading || loading) return <LoadingScreen />
  if (!isAuthenticated || !user) return null
  const hasChanges = preferences?.email_notifications_enabled !== emailNotifications

  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page page-narrow">
        <PageHeader title="Tu cuenta, a tu manera." subtitle="Perfil, seguridad, avisos y la app. Todo bajo tu control." back="/dashboard" help="/help#cuenta" />

        <Section art="camara" title="Foto de perfil">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative">
              {avatarPreview
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={avatarPreview} alt="" className="h-28 w-28 rounded-full object-cover ring-4 ring-[var(--green-tint)]" />
                : <MemberAvatar name={user.name} avatarUrl={user.avatar_url} size="xl" className="!h-28 !w-28 ring-4 ring-[var(--green-tint)]" />}
              {avatarPreview && <span className="chip chip-gold absolute -right-2 -top-1">Vista previa</span>}
            </div>
            <div className="flex w-full flex-1 flex-col gap-3">
              <p className="text-center text-sm text-muted sm:text-left">Tu familia verá esta foto en la app.</p>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileSelect} className="hidden" />
              {avatarPreview ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button onClick={handleUploadAvatar} disabled={uploadingAvatar} className="flex-1">{uploadingAvatar ? 'Guardando...' : 'Guardar foto'}</Button>
                  <Button variant="outline" onClick={resetPreview} disabled={uploadingAvatar}>Cancelar</Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploadingAvatar} className="flex-1">{user.avatar_url ? 'Cambiar foto' : 'Subir foto'}</Button>
                  {user.avatar_url && <Button variant="ghost" onClick={handleRemoveAvatar} disabled={uploadingAvatar} className="text-christmas-red hover:bg-[var(--red-tint)]">{uploadingAvatar ? 'Eliminando...' : 'Eliminar'}</Button>}
                </div>
              )}
              <p className="text-center text-xs text-muted sm:text-left">JPG, PNG, WebP o GIF. Máximo 2 MB.</p>
            </div>
          </div>
        </Section>

        <AccountDetails user={user} refresh={checkSession} />

        <Section id="tallas" art="regalo" title="Tus tallas">
          <p className="-mt-2 mb-4 text-sm text-muted">Tu familia las verá en tu carta para acertar con la ropa y el calzado.</p>
          <SizesForm key={sizesKey(user)} user={user} refresh={checkSession} />
        </Section>

        <Section id="avisos" art="campana" title="Avisos">
          <div className="space-y-3">
            <Toggle
              label="Avisos en este dispositivo"
              checked={push === 'on'}
              disabled={push !== 'on' && push !== 'off'}
              onChange={togglePush}
              hint={push === 'unsupported' ? 'Este navegador no admite avisos. En iPhone, instala antes la app en la pantalla de inicio.'
                : push === 'unavailable' ? 'Los avisos en el móvil no están disponibles en este momento.'
                : 'Un aviso en el móvil o el ordenador cuando tu familia añade un deseo.'}
            />
            <Toggle label="Notificaciones por email" checked={emailNotifications} disabled={saving} onChange={setEmailNotifications}
              hint={emailAvailable ? 'Un correo con el deseo nuevo y un enlace a su carta.' : 'El correo no está disponible ahora. Tu preferencia queda guardada y la campana sigue avisando.'} />
            <div className="flex flex-col-reverse items-center gap-2 pt-1 sm:flex-row sm:justify-end">
              {hasChanges && <p className="text-sm text-christmas-gold-dark">Tienes cambios sin guardar</p>}
              <Button onClick={handleSave} disabled={saving || !hasChanges} className="w-full sm:w-auto">{saving ? 'Guardando...' : 'Guardar cambios'}</Button>
            </div>
          </div>
        </Section>

        <Section art="instalar" title="La app">
          <p className="text-sm text-muted">
            {install.state === 'installed' ? 'Ya la estás usando como app. Se abre a pantalla completa y carga al instante.'
              : install.state === 'prompt' ? 'Instálala para abrirla desde tu pantalla de inicio como cualquier otra app.'
              : install.state === 'ios' ? 'En Safari, pulsa Compartir y después «Añadir a pantalla de inicio».'
              : 'Abre esta web en Chrome o Safari del móvil y añádela a tu pantalla de inicio.'}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {install.state === 'prompt' && <Button onClick={() => void install.install()}>Instalar la app</Button>}
            <Button variant="outline" onClick={openWhatsNew}>Ver novedades</Button>
            <Button variant="outline" onClick={startTour}>Repetir la visita guiada</Button>
          </div>
        </Section>

        <button type="button" onClick={logout} className="mt-2 flex min-h-12 w-full lg:hidden items-center justify-center rounded-full border border-border bg-white font-semibold text-christmas-red hover:bg-[var(--red-tint)]">Salir</button>
      </main>
    </div>
  )
}
