'use client'

import { Button } from '@/components/ui/button'
import { Art } from '@/components/ui/art'
import { ProductImage } from './ProductImage'
import { PRIORITY_LABELS, PRIORITY_COLORS } from '@/types'
import type { Wish, WishWithAssignment, SurpriseGift } from '@/types'

type GiftCardProps = {
  gift: Wish | WishWithAssignment | SurpriseGift
  type?: 'wish' | 'surprise'
  onEdit?: (gift: Wish | SurpriseGift) => void
  onDelete?: (gift: Wish | SurpriseGift) => void
  onAssign?: (gift: WishWithAssignment) => void
  onAssignExternal?: (gift: WishWithAssignment) => void
  onUnassign?: (gift: WishWithAssignment) => void
  showAssignment?: boolean
  showPriority?: boolean
  isOwner?: boolean
  isLoading?: boolean
  ownerLabel?: string
  disabled?: boolean
}

export function GiftCard({ gift, type = 'wish', onEdit, onDelete, onAssign, onAssignExternal, onUnassign, showAssignment = false, showPriority = true, isOwner = false, isLoading = false, ownerLabel, disabled = false }: GiftCardProps) {
  const wish = gift as WishWithAssignment
  const hasAssignment = 'is_assigned' in gift
  const external = wish.is_external_assignment
  const familyActions = !isOwner && showAssignment && hasAssignment

  return (
    <article className={`surface flex flex-col gap-3 p-3.5 ${disabled ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3.5">
        {gift.url ? <ProductImage key={gift.url} url={gift.url} title={gift.title} /> : (
          <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-2)] sm:h-24 sm:w-24"><Art name={type === 'surprise' ? 'celebracion' : 'regalo'} size={48} /></div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className={`font-semibold leading-snug text-foreground [overflow-wrap:anywhere] ${disabled ? 'line-through text-muted' : ''}`}>{gift.title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {showPriority && 'priority' in gift && <span className={`chip ${PRIORITY_COLORS[gift.priority]}`}>Prioridad {PRIORITY_LABELS[gift.priority].toLowerCase()}</span>}
            {type === 'surprise' && <span className="chip chip-gold">Sorpresa</span>}
            {showAssignment && !isOwner && hasAssignment && wish.is_assigned && (
              <span className={`chip ${wish.assigned_by_me ? 'chip-green' : 'chip-muted'}`}>
                {wish.assigned_by_me ? 'Lo regalo yo' : external ? 'Asignado a otro' : 'Asignado'}
              </span>
            )}
            {ownerLabel && <span className="chip chip-green">{ownerLabel}</span>}
          </div>
          {gift.description && <p className="mt-1.5 line-clamp-3 text-sm text-muted">{gift.description}</p>}
          {gift.url && (
            <a href={gift.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-christmas-green hover:text-christmas-green-dark">
              <Art name="enlace" size={18} /> Ver enlace
            </a>
          )}
        </div>
        {isOwner && (onEdit || onDelete) && (
          <div className="-mr-1 -mt-1 flex shrink-0 flex-col">
            {onEdit && <button type="button" className="icon-btn" aria-label={'Editar ' + gift.title} onClick={() => onEdit(gift as Wish | SurpriseGift)} disabled={isLoading}><Art name="editar" size={24} /></button>}
            {onDelete && <button type="button" className="icon-btn hover:!bg-[var(--red-tint)]" aria-label={'Eliminar ' + gift.title} onClick={() => onDelete(gift as Wish | SurpriseGift)} disabled={isLoading}><Art name="eliminar" size={24} /></button>}
          </div>
        )}
      </div>
      {familyActions && (wish.assigned_by_me || external ? (
        <Button variant="outline" size="sm" className="mt-auto" onClick={() => onUnassign?.(wish)} disabled={isLoading}>Quitar</Button>
      ) : !wish.is_assigned ? (
        <div className="mt-auto flex flex-col gap-2 sm:flex-row">
          <Button size="sm" className="flex-1" onClick={() => onAssign?.(wish)} disabled={isLoading}><Art name="regalo" size={20} />Me lo pido</Button>
          {onAssignExternal && <Button variant="secondary" size="sm" className="flex-1" onClick={() => onAssignExternal(wish)} disabled={isLoading}>Asignar a otro</Button>}
        </div>
      ) : null)}
    </article>
  )
}
