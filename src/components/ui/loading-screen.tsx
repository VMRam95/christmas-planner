import { Art } from './art'

export function LoadingScreen() {
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-2" role="status"><Art name="arbol" size={72} className="animate-pulse" /><p className="text-muted">Cargando…</p></div>
}
