'use client'

import { useEffect, useState } from 'react'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: InstallEvent | null = null
const installListeners = new Set<() => void>()

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  // Dev chunks are not content-hashed: a cache-first worker would serve stale code.
  if (process.env.NODE_ENV === 'production') void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => { /* the web keeps working without it */ })
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as InstallEvent
    installListeners.forEach((notify) => notify())
  })
  window.addEventListener('appinstalled', () => { deferred = null; installListeners.forEach((notify) => notify()) })
}

export const isStandalone = () => typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)

const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent)

/** 'installed' | 'prompt' (browser offers it) | 'ios' (Share > Add to Home Screen) | 'unavailable' */
export function useInstallState() {
  const [state, setState] = useState<'installed' | 'prompt' | 'ios' | 'unavailable'>('unavailable')
  useEffect(() => {
    const update = () => setState(isStandalone() ? 'installed' : deferred ? 'prompt' : isIos() ? 'ios' : 'unavailable')
    update()
    installListeners.add(update)
    return () => { installListeners.delete(update) }
  }, [])
  const install = async () => {
    if (!deferred) return false
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    deferred = null
    installListeners.forEach((notify) => notify())
    return outcome === 'accepted'
  }
  return { state, install }
}

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
}

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export async function currentPushSubscription() {
  if (!pushSupported()) return null
  const registration = await navigator.serviceWorker.getRegistration('/')
  return (await registration?.pushManager.getSubscription()) ?? null
}

/** Asks permission (only after the user pressed the switch) and registers this device. */
export async function enablePush(publicKey: string) {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error(permission === 'denied'
    ? 'Has bloqueado los avisos para esta web. Actívalos en los ajustes del navegador o del móvil.'
    : 'No se ha concedido el permiso de avisos.')
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()
    ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) })
      .catch(() => { throw new Error('Este navegador no ha podido activar los avisos. Prueba con la app instalada o con otro navegador.') })
  const response = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subscription.toJSON()) })
  if (!response.ok) { await subscription.unsubscribe(); throw new Error('No se pudo activar el aviso en este dispositivo.') }
}

export async function disablePush() {
  const subscription = await currentPushSubscription()
  if (!subscription) return
  await fetch('/api/push', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: subscription.endpoint }) })
  await subscription.unsubscribe()
}
