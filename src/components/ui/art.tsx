import { cn } from '@/lib/utils'

export type ArtName =
  | 'carta' | 'regalo' | 'familia' | 'campana' | 'arbol' | 'correo' | 'camara' | 'consejo' | 'secreto'
  | 'buzon-vacio' | 'reloj' | 'celebracion' | 'novedades' | 'tour' | 'instalar' | 'ayuda' | 'admin'
  | 'cuenta' | 'amigo-invisible' | 'enlace' | 'editar' | 'eliminar'
  | 'prioridad-baja' | 'prioridad-media' | 'prioridad-alta'
  | 'nav-familia' | 'nav-carta' | 'nav-cuenta' | 'nav-ayuda' | 'nav-admin' | 'nav-amigo' | 'app-icon-mark'

/** Own illustrated art (generated set, optimized WebP). Decorative unless a label is given. */
export function Art({ name, size = 40, label, className }: { name: ArtName; size?: number; label?: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static, pre-sized local art; next/image adds nothing here
    <img
      src={`/art/${name}.webp`}
      width={size}
      height={size}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      decoding="async"
      draggable={false}
      className={cn('art shrink-0 select-none', className)}
      style={{ width: size, height: size }}
    />
  )
}
