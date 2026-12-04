'use client'
import Link from 'next/link'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Modal } from '@/components/ui/modal'
import { Avatar } from '@/components/ui/avatar'
import { useToast } from '@/components/ui/toast'
import { BackLink } from '@/components/ui/back-link'
import { SecretSantaAdmin } from '@/components/admin/SecretSantaAdmin'

import type { User } from '@/types'

const ADMIN_EMAIL = 'victor.95.manuel@gmail.com'

export default function AdminPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const [users, setUsers] = useState<User[]>([])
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

¡Felices fiestas! 🎄🎁`
  }

  // Generate invite email HTML preview component
  const InviteEmailPreview = ({ familyUser }: { familyUser: User }) => (
    <div className="bg-gray-100 p-2 sm:p-4 rounded-lg">
      {/* Email client header simulation */}
      <div className="bg-white rounded-t-lg border border-gray-200 px-3 sm:px-4 py-2 sm:py-3 flex items-center gap-2 sm:gap-3">
        <div className="flex gap-1 sm:gap-1.5">
          <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-red-400" />
          <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-yellow-400" />
          <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-green-400" />
        </div>
        <div className="flex-1 text-center text-[10px] sm:text-xs text-gray-500">
          Vista previa del email
        </div>
      </div>

      {/* Email header */}
      <div className="bg-white border-x border-gray-200 px-3 sm:px-4 py-2 sm:py-3 space-y-1">
        <div className="flex items-start sm:items-center text-xs sm:text-sm">
          <span className="text-gray-500 w-12 sm:w-16 flex-shrink-0">De:</span>
          <span className="text-gray-800 break-all">Christmas Planner &lt;noreply@christmas-planner.app&gt;</span>
        </div>
        <div className="flex items-start sm:items-center text-xs sm:text-sm">
          <span className="text-gray-500 w-12 sm:w-16 flex-shrink-0">Para:</span>
          <span className="text-gray-800 break-all">{familyUser.name} &lt;{familyUser.email}&gt;</span>
        </div>
        <div className="flex items-start sm:items-center text-xs sm:text-sm">
          <span className="text-gray-500 w-12 sm:w-16 flex-shrink-0">Asunto:</span>
          <span className="text-gray-800 font-medium">🎄 ¡Has sido invitado al Christmas Planner!</span>
        </div>
      </div>

      {/* Email body */}
      <div className="bg-white rounded-b-lg border border-t-0 border-gray-200 overflow-hidden">
        {/* Christmas header banner */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 px-4 sm:px-6 py-6 sm:py-8 text-center">
          <div className="text-3xl sm:text-5xl mb-2">🎄</div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Christmas Planner</h1>
          <p className="text-red-100 text-xs sm:text-sm mt-1">La app para organizar los regalos de la familia</p>
        </div>

        {/* Content */}
        <div className="px-4 sm:px-6 py-4 sm:py-6">
          <p className="text-gray-800 text-base sm:text-lg mb-3 sm:mb-4">
            ¡Hola <strong>{familyUser.name}</strong>! 👋
          </p>

          <p className="text-gray-600 text-sm sm:text-base mb-3 sm:mb-4">
            Has sido invitado/a a participar en el <strong>Christmas Planner</strong> de la familia.
          </p>

          <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
            <p className="text-green-800 font-medium mb-2 text-xs sm:text-sm">Con esta aplicación podrás:</p>
            <ul className="text-green-700 space-y-1 text-xs sm:text-sm">
              <li className="flex items-center gap-2">
                <span>📝</span> Crear tu carta de deseos navideños
              </li>
              <li className="flex items-center gap-2">
                <span>👀</span> Ver las cartas de otros miembros de la familia
              </li>
              <li className="flex items-center gap-2">
                <span>🎁</span> Asignarte regalos para que nadie repita
              </li>
            </ul>
          </div>

          {/* CTA Button */}
          <div className="text-center mb-4 sm:mb-6">
            <div className="inline-block bg-gradient-to-r from-green-600 to-green-700 text-white font-bold py-2 sm:py-3 px-6 sm:px-8 rounded-lg shadow-lg text-sm sm:text-base">
              Acceder a Christmas Planner
            </div>
            <p className="text-[10px] sm:text-xs text-gray-400 mt-2 break-all">{APP_URL}</p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4 mb-3 sm:mb-4">
            <p className="text-gray-600 text-xs sm:text-sm">
              <strong>📧 Tu email de acceso:</strong>
            </p>
            <p className="text-gray-800 font-mono bg-white px-2 sm:px-3 py-1.5 sm:py-2 rounded border mt-2 text-xs sm:text-sm break-all">
              {familyUser.email}
            </p>
          </div>

          <p className="text-gray-500 text-xs sm:text-sm text-center">
            Si es tu primer acceso, pulsa Crear o recuperar contraseña y usa tu email autorizado para elegirla.
          </p>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-4 sm:px-6 py-3 sm:py-4 text-center">
          <p className="text-xl sm:text-2xl mb-2">🎄🎁🎅</p>
          <p className="text-gray-600 font-medium text-sm sm:text-base">¡Felices Fiestas!</p>
          <p className="text-gray-400 text-[10px] sm:text-xs mt-2">
            Vista previa de la invitación de Christmas Planner
          </p>
        </div>
      </div>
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

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <span className="text-4xl animate-bounce block">🎄</span>
          <p className="mt-2 text-muted">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !isAdmin) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <Link href="/help#administracion" className="help-link mb-5">Guía de esta pantalla →</Link>
        <BackLink href="/dashboard" label="Volver al dashboard" className="mb-4 sm:mb-6" />

        {/* Page header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground flex items-center gap-2">
            🎄 Administración de Familia
          </h1>
          <p className="text-sm sm:text-base text-muted mt-1">
            Gestiona los miembros de tu familia navideña
          </p>
        </div>

        <SecretSantaAdmin members={users} />

        {/* Main section header */}
        <div className="mb-3 sm:mb-4">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground flex items-center gap-2">
            👨‍👩‍👧‍👦 Miembros de Familia
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Agrega, edita y gestiona los miembros de tu familia
          </p>
        </div>

        {/* Add user form */}
        <Card className="mb-4 sm:mb-6">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">➕ Agregar Miembro</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddUser} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label htmlFor="name" className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                    Nombre
                  </label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Ej: María García"
                    maxLength={80}
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    disabled={actionLoading}
                    className="h-11 sm:h-10"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Ej: maria@email.com"
                    maxLength={254}
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    disabled={actionLoading}
                    className="h-11 sm:h-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="avatar" className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                  Foto - Opcional
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                  {/* Preview */}
                  {newUserAvatarPreview ? (
                    <div className="relative">
                      <img
                        src={newUserAvatarPreview}
                        alt="Preview"
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-christmas-green"
                      />
                      <button
                        type="button"
                        onClick={clearNewAvatar}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-christmas-red text-white rounded-full flex items-center justify-center text-xs hover:bg-christmas-red-dark touch-manipulation"
                        disabled={actionLoading}
                      >
                        &times;
                      </button>
                    </div>
                  ) : (
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-xl sm:text-2xl">
                      📷
                    </div>
                  )}
                  <div className="flex-1 w-full">
                    <input
                      id="avatar"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleNewAvatarChange}
                      disabled={actionLoading}
                      className="block w-full text-xs sm:text-sm text-gray-500 file:mr-2 sm:file:mr-4 file:py-2 file:px-3 sm:file:px-4 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-medium file:bg-christmas-green/10 file:text-christmas-green hover:file:bg-christmas-green/20 file:cursor-pointer cursor-pointer"
                    />
                    <p className="text-xs text-muted mt-1">
                      JPG, PNG, WebP o GIF. Máximo 2MB
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-christmas-red/10 border border-christmas-red/20 rounded-lg">
                  <p className="text-xs sm:text-sm text-christmas-red">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={actionLoading || !newUserName.trim() || !newUserEmail.trim()}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] text-sm sm:text-base"
              >
                {uploadingAvatar ? 'Subiendo imagen...' : actionLoading ? 'Agregando...' : 'Agregar Miembro'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Users list */}
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <span className="text-base sm:text-lg">👥 Miembros de la Familia</span>
              <span className="text-xs sm:text-sm font-normal text-muted">
                Total: {users.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {users.length === 0 ? (
              <div className="py-6 sm:py-8 text-center">
                <span className="text-3xl sm:text-4xl block mb-2">👨‍👩‍👧‍👦</span>
                <p className="text-sm sm:text-base text-muted">No hay miembros registrados</p>
                <p className="text-xs sm:text-sm text-muted mt-1">
                  Agrega el primer miembro arriba
                </p>
              </div>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {users.map((familyUser) => (
                  <div
                    key={familyUser.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-christmas-snow rounded-lg border border-border hover:shadow-sm transition-shadow"
                  >
                    {/* Avatar and info section */}
                    <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0 w-full sm:w-auto">
                      {/* Avatar */}
                      <Avatar
                        name={familyUser.name}
                        avatarUrl={familyUser.avatar_url}
                        size="lg"
                        className="flex-shrink-0"
                      />

                      {/* User info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium text-sm sm:text-base text-foreground truncate">
                            {familyUser.name}
                          </h3>
                          {familyUser.email === ADMIN_EMAIL && (
                            <span className="inline-flex items-center px-2 py-0.5 text-xs bg-christmas-gold/20 text-christmas-gold-dark rounded-full whitespace-nowrap">
                              👑 Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-muted truncate">{familyUser.email}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      {/* Invite button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openInviteModal(familyUser)}
                        disabled={actionLoading}
                        className="text-christmas-green hover:text-christmas-green-dark hover:bg-christmas-green/10 min-h-[44px] sm:min-h-[36px] text-xs sm:text-sm flex-1 sm:flex-initial"
                      >
                        📧 <span className="hidden sm:inline ml-1">Invitar</span>
                      </Button>

                      {/* Edit button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(familyUser)}
                        disabled={actionLoading}
                        className="hover:bg-christmas-gold/10 min-h-[44px] sm:min-h-[36px] px-3 sm:px-4"
                      >
                        ✏️
                      </Button>

                      {/* Delete button */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteModal(familyUser)}
                        disabled={actionLoading || familyUser.email === ADMIN_EMAIL}
                        className="text-christmas-red hover:text-christmas-red-dark hover:bg-christmas-red/10 min-h-[44px] sm:min-h-[36px] px-3 sm:px-4"
                      >
                        🗑️
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info note */}
        <p className="mt-4 text-xs text-center text-muted">
          ℹ️ Los miembros eliminados perderán acceso a sus deseos y asignaciones
        </p>
      </main>

      {/* Edit member modal */}
      <Modal
        isOpen={editModal.isOpen}
        onClose={closeEditModal}
        title="✏️ Editar Miembro"
        preventClose={actionLoading}
      >
        <form onSubmit={handleUpdateUser}>
          <div className="px-4 sm:px-6 py-4 space-y-4">
            {/* Preview avatar */}
            {editModal.user && (
              <div className="flex justify-center">
                <Avatar
                  name={editName || editModal.user.name}
                  avatarUrl={editAvatarPreview || editAvatarUrl}
                  size="xl"
                />
              </div>
            )}

            <div>
              <label htmlFor="edit-name" className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                Nombre
              </label>
              <Input
                id="edit-name"
                type="text"
                placeholder="Ej: María García"
                maxLength={80}
                    value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={actionLoading}
                required
                className="h-11 sm:h-10"
              />
            </div>

            <div>
              <label htmlFor="edit-email" className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                Email
              </label>
              <Input
                id="edit-email"
                type="email"
                placeholder="Ej: maria@email.com"
                maxLength={254}
                    value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                disabled={actionLoading}
                required
                className="h-11 sm:h-10"
              />
            </div>

            <div>
              <label htmlFor="edit-avatar" className="block text-xs sm:text-sm font-medium text-foreground mb-1">
                Cambiar Foto - Opcional
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                <input
                  id="edit-avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleEditAvatarChange}
                  disabled={actionLoading}
                  className="block w-full text-xs sm:text-sm text-gray-500 file:mr-2 sm:file:mr-4 file:py-2 file:px-3 sm:file:px-4 file:rounded-lg file:border-0 file:text-xs sm:file:text-sm file:font-medium file:bg-christmas-green/10 file:text-christmas-green hover:file:bg-christmas-green/20 file:cursor-pointer cursor-pointer"
                />
                {editAvatarFile && (
                  <button
                    type="button"
                    onClick={clearEditAvatar}
                    className="text-christmas-red hover:text-christmas-red-dark text-xs sm:text-sm min-h-[44px] sm:min-h-auto px-3 py-2 sm:p-0 border sm:border-0 rounded-lg sm:rounded-none border-christmas-red/30 sm:border-transparent touch-manipulation"
                    disabled={actionLoading}
                  >
                    Cancelar
                  </button>
                )}
              </div>
              <p className="text-xs text-muted mt-1">
                JPG, PNG, WebP o GIF. Máximo 2MB
              </p>
            </div>
          </div>

          <div className="px-4 sm:px-6 py-4 border-t border-border flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={closeEditModal}
              disabled={actionLoading}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] order-2 sm:order-1"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={actionLoading || !editName.trim() || !editEmail.trim()}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] order-1 sm:order-2"
            >
              {uploadingAvatar ? 'Subiendo imagen...' : actionLoading ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation modal */}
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

      {/* Invite email preview modal */}
      <Modal
        isOpen={inviteModal.isOpen}
        onClose={closeInviteModal}
        title="📧 Invitar a la familia"
        size="lg"
        preventClose={sendingInvite}
      >
        <div className="px-4 sm:px-6 py-4">
          {inviteModal.user && (
            <>
              <p className="text-xs sm:text-sm text-muted mb-4">
                Así se vería el email de invitación para <strong>{inviteModal.user.name}</strong>:
              </p>

              {/* HTML Email preview */}
              <div className="max-h-[50vh] sm:max-h-[60vh] overflow-y-auto">
                <InviteEmailPreview familyUser={inviteModal.user} />
              </div>
            </>
          )}
        </div>

        <div className="px-4 sm:px-6 py-4 border-t border-border flex flex-col sm:flex-row justify-between gap-3">
          <Button
            variant="outline"
            onClick={copyEmailToClipboard}
            disabled={sendingInvite}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] order-3 sm:order-1"
          >
            📋 Copiar texto
          </Button>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={closeInviteModal}
              disabled={sendingInvite}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] order-2 sm:order-1"
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleSendInvite}
              disabled={sendingInvite}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] order-1 sm:order-2"
            >
              {sendingInvite ? 'Enviando...' : '📧 Enviar email'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
