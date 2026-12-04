/** Spinner with a specific message for the action in progress. `overlay` blocks the screen while it saves. */
export function Busy({ title, detail, overlay = false }: { title: string; detail?: string; overlay?: boolean }) {
  const card = <div className="busy-card" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" /><strong>{title}</strong>{detail && <small>{detail}</small>}</div>
  return overlay ? <div className="busy-overlay">{card}</div> : <div className="flex justify-center py-8">{card}</div>
}
