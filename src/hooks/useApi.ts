'use client'

import { useCallback, useEffect, useState } from 'react'

// In-memory only: private family data never touches disk and disappears on reload or logout.
// Returning to a screen shows the last data at once and refreshes it in the background.
const cache = new Map<string, unknown>()
const listeners = new Map<string, Set<(value: unknown) => void>>()

export function clearApiCache() { cache.clear() }

/** Replace or update a cached response and every mounted reader of it. */
export function setApiData<T>(url: string, update: T | ((prev: T | undefined) => T)) {
  const value = typeof update === 'function' ? (update as (prev: T | undefined) => T)(cache.get(url) as T | undefined) : update
  cache.set(url, value)
  listeners.get(url)?.forEach((notify) => notify(value))
}

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url)
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.success) throw new Error(body?.error || 'No se pudo cargar la información')
  return body.data as T
}

export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | undefined>(() => (url ? cache.get(url) as T | undefined : undefined))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(() => !!url && !cache.has(url))

  const reload = useCallback(async () => {
    if (!url) return
    setLoading(!cache.has(url))
    try { setApiData(url, await load<T>(url)); setError('') }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cargar la información') }
    finally { setLoading(false) }
  }, [url])

  useEffect(() => {
    if (!url) return
    const notify = (value: unknown) => setData(value as T)
    if (!listeners.has(url)) listeners.set(url, new Set())
    listeners.get(url)!.add(notify)
    setData(cache.get(url) as T | undefined)
    void reload()
    return () => { listeners.get(url)?.delete(notify) }
  }, [url, reload])

  const mutate = useCallback((update: T | ((prev: T | undefined) => T)) => { if (url) setApiData(url, update) }, [url])
  // A URL that just became available (e.g. built from other data) is loading before its effect runs.
  return { data, error, loading: loading || (!!url && data === undefined && !error), reload, mutate }
}
