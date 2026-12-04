'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { Header, PageHeader, ADMIN_EMAIL } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Modal } from '@/components/ui/modal'
import { MemberAvatar } from '@/components/ui/member-avatar'
import { Art } from '@/components/ui/art'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { useToast } from '@/components/ui/toast'
import { SecretSantaAdmin } from '@/components/admin/SecretSantaAdmin'

import type { User } from '@/types'

export default function AdminPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [adding, setAdding] = useState(false)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserAvatarFile, setNewUserAvatarFile] = useState<File | null>(null)
  const [newUserAvatarPreview, setNewUserAvatarPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  })
  const [editModal, setEditModal] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  })
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null)
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null)
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(null)
  const [inviteModal, setInviteModal] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  })
  const [sendingInvite, setSendingInvite] = useState(false)

  // App URL (placeholder for Vercel deployment)
  const APP_URL = 'https://christmas-planner.vercel.app'

  // Check if current user is admin
  const isAdmin = user?.email === ADMIN_EMAIL

  // Redirect if not authenticated or not admin
  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push('/')
      } else if (!isAdmin) {
        router.push('/dashboard')
      }
    }
  }, [authLoading, isAuthenticated, isAdmin, router])

  // Fetch users
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      fetchUsers()
    }
  }, [isAuthenticated, isAdmin])

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users')
      const data = await response.json()
      if (data.success) {
        setUsers(data.data)
      } else {
        setError(data.error || 'Error al cargar usuarios')
      }
    } catch (err) {
      console.error('Error fetching users:', err)
      setError('Error al cargar usuarios')
    } finally {
      setLoading(false)
    }
  }

  // Upload avatar file
  const uploadAvatarFile = async (file: File): Promise<string | null> => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/upload/avatar', {
      method: 'POST',
      body: formData,
    })

    const data = await response.json()
    if (data.success) {
      return data.data.url
    }
    throw new Error(data.error || 'Error al subir imagen')
  }

  // Handle file selection for new user
  const handleNewAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setNewUserAvatarFile(file)
      // Create preview URL
      const previewUrl = URL.createObjectURL(file)
      setNewUserAvatarPreview(previewUrl)
    }
  }

  // Clear new avatar selection
  const clearNewAvatar = () => {
    setNewUserAvatarFile(null)
    if (newUserAvatarPreview) {
      URL.revokeObjectURL(newUserAvatarPreview)
      setNewUserAvatarPreview(null)
    }
  }

  // Add new user
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!newUserName.trim() || !newUserEmail.trim()) {
      setError('Nombre y email son requeridos')
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(newUserEmail)) {
      setError('Email inválido')
      return
    }

    setActionLoading(true)
    try {
      let avatarUrl: string | null = null

      // Upload avatar if file selected
      if (newUserAvatarFile) {
        setUploadingAvatar(true)
        try {
          avatarUrl = await uploadAvatarFile(newUserAvatarFile)
        } catch (err) {
          console.error('Error uploading avatar:', err)
          showToast('Error al subir la imagen', 'error')
          setActionLoading(false)
          setUploadingAvatar(false)
          return
        }
        setUploadingAvatar(false)
      }

      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim().toLowerCase(),
          avatar_url: avatarUrl,
        }),
      })

      const data = await response.json()
      if (data.success) {
        setUsers((prev) => [...prev, data.data].sort((a, b) => a.name.localeCompare(b.name)))
        setNewUserName('')
        setNewUserEmail('')
        clearNewAvatar()
        setAdding(false)
        showToast(`${data.data.name} agregado correctamente`, 'success')
      } else {
        showToast(data.error || 'Error al agregar usuario', 'error')
      }
    } catch (err) {
      console.error('Error adding user:', err)
      showToast('Error al agregar usuario', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Handle file selection for edit
  const handleEditAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setEditAvatarFile(file)
      // Create preview URL
      const previewUrl = URL.createObjectURL(file)
      setEditAvatarPreview(previewUrl)
    }
  }

  // Clear edit avatar selection
  const clearEditAvatar = () => {
    setEditAvatarFile(null)
    if (editAvatarPreview) {
      URL.revokeObjectURL(editAvatarPreview)
      setEditAvatarPreview(null)
    }
  }

  // Open edit modal
  const openEditModal = (familyUser: User) => {
    setEditModal({ isOpen: true, user: familyUser })
    setEditName(familyUser.name)
    setEditEmail(familyUser.email)
    setEditAvatarUrl(familyUser.avatar_url)
    setEditAvatarFile(null)
    setEditAvatarPreview(null)
  }

  // Close edit modal
  const closeEditModal = () => {
    setEditModal({ isOpen: false, user: null })
    setEditName('')
    setEditEmail('')
    setEditAvatarUrl(null)
    clearEditAvatar()
  }

  // Update user
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editModal.user) return

    if (!editName.trim() || !editEmail.trim()) {
      showToast('Nombre y email son requeridos', 'error')
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(editEmail)) {
      showToast('Email inválido', 'error')
      return
    }

    setActionLoading(true)
    try {
      let avatarUrl = editAvatarUrl

      // Upload new avatar if file selected
      if (editAvatarFile) {
        setUploadingAvatar(true)
        try {
          avatarUrl = await uploadAvatarFile(editAvatarFile)
        } catch (err) {
          console.error('Error uploading avatar:', err)
          showToast('Error al subir la imagen', 'error')
          setActionLoading(false)
          setUploadingAvatar(false)
          return
        }
        setUploadingAvatar(false)
      }

      const response = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editModal.user.id,
          name: editName.trim(),
          email: editEmail.trim().toLowerCase(),
          avatar_url: avatarUrl,
        }),
      })

      const data = await response.json()
      if (data.success) {
        setUsers((prev) =>
          prev
            .map((u) => (u.id === data.data.id ? data.data : u))
            .sort((a, b) => a.name.localeCompare(b.name))
        )
        showToast(`${data.data.name} actualizado correctamente`, 'success')
        closeEditModal()
      } else {
        showToast(data.error || 'Error al actualizar usuario', 'error')
      }
    } catch (err) {
      console.error('Error updating user:', err)
      showToast('Error al actualizar usuario', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  // Open delete confirmation modal
  const openDeleteModal = (familyUser: User) => {
    setDeleteModal({ isOpen: true, user: familyUser })
  }

  // Close delete modal
  const closeDeleteModal = () => {
    setDeleteModal({ isOpen: false, user: null })
  }

  // Open invite modal
  const openInviteModal = (familyUser: User) => {
    setInviteModal({ isOpen: true, user: familyUser })
  }

  // Close invite modal
  const closeInviteModal = () => {
    setInviteModal({ isOpen: false, user: null })
  }

  // Copy email text to clipboard
  const copyEmailToClipboard = () => {
    if (!inviteModal.user) return
    const emailText = getInviteEmailText(inviteModal.user)
    navigator.clipboard.writeText(emailText)
    showToast('Texto copiado al portapapeles', 'success')
  }

  // Send invite email via email-service API
  const handleSendInvite = async () => {
    if (!inviteModal.user) return

    setSendingInvite(true)
    try {
      const response = await fetch('/api/admin/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inviteModal.user.name,
          email: inviteModal.user.email,
        }),
      })

      const data = await response.json()

      if (data.success) {
        showToast(`Invitación enviada a ${inviteModal.user.email}`, 'success')
        closeInviteModal()
      } else {
        showToast(data.error || 'Error al enviar la invitación', 'error')
      }
    } catch (err) {
      console.error('Error sending invite:', err)
      showToast('Error al enviar la invitación', 'error')
    } finally {
      setSendingInvite(false)
    }
  }

  // Generate invite email text (plain text for clipboard)
  const getInviteEmailText = (familyUser: User) => {
    return `¡Hola ${familyUser.name}!

Has sido invitado/a a participar en el Christmas Planner de la familia.

En esta aplicación podrás:
- Crear tu carta de deseos navideños
- Ver las cartas de otros miembros de la familia
- Asignarte regalos para que nadie repita

Para acceder, simplemente entra en:
${APP_URL}

Usa tu email: ${familyUser.email}
Si es tu primer acceso, pulsa Crear o recuperar contraseña para elegirla por email. Después podrás iniciar sesión.

¡Felices fiestas!`
  }

  // Preview of the invitation e-mail as the member will receive it.
  const InviteEmailPreview = ({ familyUser }: { familyUser: User }) => (
    <div className="overflow-hidden rounded-2xl border border-border bg-white text-sm">
      <dl className="space-y-1 border-b border-border bg-[var(--surface-2)] px-4 py-3 text-xs">
        <div className="flex gap-2"><dt className="w-14 shrink-0 text-muted">De</dt><dd className="break-all">Christmas Planner &lt;noreply@christmas-planner.app&gt;</dd></div>
        <div className="flex gap-2"><dt className="w-14 shrink-0 text-muted">Para</dt><dd className="break-all">{familyUser.name} &lt;{familyUser.email}&gt;</dd></div>
        <div className="flex gap-2"><dt className="w-14 shrink-0 text-muted">Asunto</dt><dd className="font-semibold">¡Has sido invitado al Christmas Planner!</dd></div>
      </dl>
      <div className="hero rounded-none text-center shadow-none">
        <Art name="arbol" size={64} className="relative z-[1] mx-auto" />
        <p className="relative z-[1] mt-1 font-display text-2xl font-semibold">Christmas Planner</p>
        <p className="relative z-[1] text-sm">La app para organizar los regalos de la familia</p>
      </div>
      <div className="space-y-4 p-5">
        <p className="text-base">¡Hola <strong>{familyUser.name}</strong>!</p>
        <p className="text-muted">Has sido invitado/a a participar en el <strong>Christmas Planner</strong> de la familia.</p>
        <ul className="space-y-2 rounded-2xl bg-[var(--green-tint)] p-4 text-christmas-green-dark">
          <li className="flex items-center gap-2"><Art name="carta" size={24} />Crear tu carta de deseos navideños</li>
          <li className="flex items-center gap-2"><Art name="familia" size={24} />Ver las cartas de otros miembros de la familia</li>
          <li className="flex items-center gap-2"><Art name="regalo" size={24} />Asignarte regalos para que nadie repita</li>
        </ul>
        <div className="text-center">
          <span className="inline-block rounded-full bg-christmas-green px-6 py-3 font-bold text-white">Acceder a Christmas Planner</span>
          <p className="mt-2 break-all text-xs text-muted">{APP_URL}</p>
        </div>
        <div className="rounded-2xl border border-border p-3">
          <p className="text-muted">Tu email de acceso</p>
          <p className="mt-1 break-all font-mono">{familyUser.email}</p>
        </div>
        <p className="text-center text-xs text-muted">Si es tu primer acceso, pulsa Crear o recuperar contraseña y usa tu email autorizado para elegirla.</p>
      </div>
      <p className="border-t border-border bg-[var(--surface-2)] px-4 py-3 text-center font-semibold text-christmas-green-dark">¡Felices fiestas!</p>
    </div>
  )

  // Delete user (called after modal confirmation)
  const handleDeleteUser = async () => {
    if (!deleteModal.user) return

    const { id: userId, name: userName } = deleteModal.user

    setActionLoading(true)
    try {
      const response = await fetch(`/api/admin/users?id=${userId}`, {
        method: 'DELETE',
      })

      const data = await response.json()
      if (data.success) {
        setUsers((prev) => prev.filter((u) => u.id !== userId))
        showToast(`${userName} eliminado correctamente`, 'success')
        closeDeleteModal()
      } else {
        showToast(data.error || 'Error al eliminar usuario', 'error')
      }
    } catch (err) {
      console.error('Error deleting user:', err)
      showToast('Error al eliminar usuario', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  if (authLoading || loading) return <LoadingScreen />
  if (!isAuthenticated || !isAdmin) return null

  // Native file inputs show the browser's language; a styled label keeps the button in Spanish.
  const fileButton = (id: string, file: File | null) => <span className="flex min-w-0 items-center gap-3"><label htmlFor={id} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full bg-[var(--green-tint)] px-4 text-sm font-semibold text-christmas-green-dark peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-christmas-green">Elegir foto</label><span className="truncate text-sm text-muted">{file ? file.name : 'Ninguna seleccionada'}</span></span>

  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page page-narrow">
        <PageHeader title="Administración" subtitle="Quién forma parte de la familia en la app." back="/dashboard" help="/help#administracion" />

        {error && !adding && <p role="alert" className="form-alert mb-3">{error}</p>}
        <SecretSantaAdmin members={users} />

        <div className="section-title"><h2 className="flex flex-1 items-center gap-[.6rem]"><Art name="admin" size={30} />Miembros de Familia<span className="count">{users.length}</span></h2>
          <Button type="button" size="sm" onClick={() => setAdding(true)}>Añadir miembro</Button></div>
        {users.length === 0 ? (
          <div className="surface flex flex-col items-center p-8 text-center"><Art name="familia" size={80} /><p className="mt-2 text-muted">No hay miembros registrados. Añade el primero con «Añadir miembro».</p></div>
        ) : (
          <ul className="surface list-divided overflow-hidden">
            {users.map((familyUser) => (
              <li key={familyUser.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                <MemberAvatar name={familyUser.name} avatarUrl={familyUser.avatar_url} size="sm" />
                {/* The minimum width moves the actions to their own line on phones instead of squeezing the email. */}
                <div className="min-w-[12rem] flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="truncate">{familyUser.name}</span>
                    {familyUser.email === ADMIN_EMAIL && <span className="chip chip-gold">Admin</span>}
                  </p>
                  <p className="text-sm text-muted [overflow-wrap:anywhere]">{familyUser.email}</p>
                </div>
                <div className="ml-auto flex items-center">
                  <button type="button" className="icon-btn" onClick={() => openInviteModal(familyUser)} disabled={actionLoading} aria-label={'Invitar a ' + familyUser.name}><Art name="correo" size={26} /></button>
                  <button type="button" className="icon-btn" onClick={() => openEditModal(familyUser)} disabled={actionLoading} aria-label={'Editar ' + familyUser.name}><Art name="editar" size={24} /></button>
                  <button type="button" className="icon-btn hover:!bg-[var(--red-tint)] disabled:opacity-30" onClick={() => openDeleteModal(familyUser)} disabled={actionLoading || familyUser.email === ADMIN_EMAIL} aria-label={'Eliminar ' + familyUser.name}><Art name="eliminar" size={24} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-center text-xs text-muted">Quien se elimina pierde el acceso, sus deseos y sus asignaciones.</p>
      </main>

      <Modal isOpen={adding} onClose={() => { setAdding(false); setError('') }} title="Añadir miembro" art="familia" preventClose={actionLoading}
        footer={<>
          <Button type="button" variant="outline" onClick={() => { setAdding(false); setError('') }} disabled={actionLoading}>Cancelar</Button>
          <Button type="submit" form="add-member" disabled={actionLoading || !newUserName.trim() || !newUserEmail.trim()}>{uploadingAvatar ? 'Subiendo imagen...' : actionLoading ? 'Agregando...' : 'Agregar miembro'}</Button>
        </>}>
        <form id="add-member" onSubmit={handleAddUser} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Input id="name" label="Nombre" placeholder="Ej: María García" maxLength={80} value={newUserName} onChange={(e) => setNewUserName(e.target.value)} disabled={actionLoading} />
            <Input id="email" label="Email" type="email" placeholder="Ej: maria@email.com" maxLength={254} value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} disabled={actionLoading} />
          </div>
          <div>
            <label htmlFor="avatar" className="field-label">Foto (opcional)</label>
            <div className="flex items-center gap-3">
              {newUserAvatarPreview ? (
                <div className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={newUserAvatarPreview} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-christmas-green" />
                  <button type="button" onClick={clearNewAvatar} disabled={actionLoading} aria-label="Quitar foto" className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-christmas-red text-sm text-white">×</button>
                </div>
              ) : (
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-dashed border-border bg-[var(--surface-2)]"><Art name="camara" size={30} /></div>
              )}
              <div className="min-w-0 flex-1">
                <input id="avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleNewAvatarChange} disabled={actionLoading} className="peer sr-only" />
                {fileButton('avatar', newUserAvatarFile)}
                <p className="mt-1 text-xs text-muted">JPG, PNG, WebP o GIF. Máximo 2 MB.</p>
              </div>
            </div>
          </div>
          {error && <p role="alert" className="form-alert">{error}</p>}
        </form>
      </Modal>

      <Modal isOpen={editModal.isOpen} onClose={closeEditModal} title="Editar miembro" art="editar" preventClose={actionLoading}
        footer={<>
          <Button type="button" variant="outline" onClick={closeEditModal} disabled={actionLoading}>Cancelar</Button>
          <Button type="submit" form="edit-member" disabled={actionLoading || !editName.trim() || !editEmail.trim()}>{uploadingAvatar ? 'Subiendo imagen...' : actionLoading ? 'Guardando...' : 'Guardar cambios'}</Button>
        </>}>
        <form id="edit-member" onSubmit={handleUpdateUser} className="space-y-4">
          {editModal.user && <div className="flex justify-center"><MemberAvatar name={editName || editModal.user.name} avatarUrl={editAvatarPreview || editAvatarUrl} size="xl" /></div>}
          <Input id="edit-name" label="Nombre" placeholder="Ej: María García" maxLength={80} value={editName} onChange={(e) => setEditName(e.target.value)} disabled={actionLoading} required />
          <Input id="edit-email" label="Email" type="email" placeholder="Ej: maria@email.com" maxLength={254} value={editEmail} onChange={(e) => setEditEmail(e.target.value)} disabled={actionLoading} required />
          <div>
            <label htmlFor="edit-avatar" className="field-label">Cambiar foto (opcional)</label>
            <div className="flex items-center gap-2">
              <input id="edit-avatar" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleEditAvatarChange} disabled={actionLoading} className="peer sr-only" />
              {fileButton('edit-avatar', editAvatarFile)}
              {editAvatarFile && <Button type="button" variant="ghost" size="sm" onClick={clearEditAvatar} disabled={actionLoading}>Quitar</Button>}
            </div>
            <p className="mt-1 text-xs text-muted">JPG, PNG, WebP o GIF. Máximo 2 MB.</p>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={closeDeleteModal}
        onConfirm={handleDeleteUser}
        title="Eliminar miembro"
        message={`¿Estás seguro de que quieres eliminar a "${deleteModal.user?.name}"? Esta acción eliminará todos sus deseos y asignaciones.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="danger"
        loading={actionLoading}
      />

      <Modal isOpen={inviteModal.isOpen} onClose={closeInviteModal} title="Invitar a la familia" art="correo" size="lg" preventClose={sendingInvite}
        footer={<>
          <Button variant="outline" onClick={copyEmailToClipboard} disabled={sendingInvite} className="sm:mr-auto">Copiar texto</Button>
          <Button variant="outline" onClick={closeInviteModal} disabled={sendingInvite}>Cancelar</Button>
          <Button onClick={handleSendInvite} disabled={sendingInvite}>{sendingInvite ? 'Enviando...' : 'Enviar email'}</Button>
        </>}>
        {inviteModal.user && (
          <>
            <p className="mb-3 text-sm text-muted">Así verá <strong>{inviteModal.user.name}</strong> la invitación:</p>
            <InviteEmailPreview familyUser={inviteModal.user} />
          </>
        )}
      </Modal>
    </div>
  )
}
