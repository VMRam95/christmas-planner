# App instalable y amigo invisible · CAS 6111 y 6116 — 04/12/2026

Rediseño como app (PWA, arte propio, avisos, caché de imágenes) y amigo invisible dentro de la
app, aprobados por el propietario en dos rondas con la herramienta de revisión y publicados el
04/12/2026.

- En `main`: PR #3 (`e6915df`), y PR #5 y #6 de documentación; la PR #4 quedó incluida. Vercel
  verde (`881b016`).
- Supabase alojado: migraciones 007 y 008 aplicadas. Plantilla
  `christmas-planner/secret-santa-draw` v1 en el email-service. Claves VAPID en Vercel.
- Sorteo 2026 hecho por orden del propietario: los 5 miembros, sin exclusiones, sin presupuesto
  ni fecha. Correo enviado una vez (5/5). Nadie, tampoco el agente, ha visto el resultado.
  **No repetir el sorteo ni reenviar correos** salvo nueva orden expresa.
- Decisión del propietario: los agentes mergean sus PR verificadas y gestionan Vercel sin
  preguntar (AGENTS.md). Enviar correos a personas sigue exigiendo una orden expresa.
- Pendiente: probar instalación y avisos en un móvil real.

Fuentes canónicas: [rediseño](../../docs/rediseno-app-2026-12.md) y
[amigo invisible](../../docs/amigo-invisible.md). Evidencias en `artifacts/redesign-6111/`
(sin versionar, en el worktree CAS `christmas-planner-3`).
