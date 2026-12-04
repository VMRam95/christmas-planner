# Rediseño como app (diciembre 2026)

Tarea CAS 6111, rama `cas/christmas-planner-3`. Estado a 04/12/2026: **implementado y validado en local; pendiente de la revisión visual del propietario y de la PR contra `main`**. No está publicado: Vercel despliega solo al mergear en `main`.

## Qué incluye

- Rediseño de móvil y escritorio de todas las pantallas: Inicio, Mi carta, Carta de un familiar, Mi cuenta, Ayuda, Administración, Acceso y Recuperar acceso.
- Pantallas nuevas: hoja «Nuevo deseo», panel de avisos de la campana y ventana de novedades.
- Foto de perfil en la cabecera y en el saludo (antes salía la inicial aunque hubiera foto).
- Icono propio de la app y 32 ilustraciones (`public/art/*.webp`) en lugar de la estrella, los emojis y los iconos de línea. Generadas por un worker de Codex con `image_gen`; los originales están en `artifacts/redesign-6111/arte/`, que es local y no está versionado.
- App instalable: manifiesto, iconos, service worker, página sin conexión, avisos push por dispositivo (`/api/push`), novedades una vez por versión (`src/lib/release.ts`) y visita guiada repetible.
- Imágenes de productos: caché `immutable` de 30 días y servicio desde el dispositivo mediante el service worker. Al volver a una carta se descargan 0 imágenes. La caché se borra al salir.
- Migración `007_app_experience.sql`. Configuración y activación descritas en el [README](../README.md).

## Decisiones

- El service worker solo se registra en producción, para que `next dev` no sirva código antiguo.
- Las imágenes de productos se guardan en el dispositivo, pero no las respuestas de la API: los datos familiares no quedan disponibles sin sesión.
- Los avisos solo abren rutas propias; cualquier otro enlace lleva a `/dashboard`.
- Entre 1024 y 1279 px el nombre junto al avatar se oculta para que quepan los cinco enlaces; el avatar conserva el nombre accesible.

## Validación (04/12/2026)

| Comprobación | Resultado |
|---|---|
| `pnpm test` | 16/16 |
| `pnpm test:db` | 4/4 |
| `pnpm seed:local && pnpm test:e2e` (`next dev`) | 17/17 |
| `pnpm test:product-images:e2e` | 5/5 |
| `pnpm test:pwa:e2e` (build en `next start`) | 3/3; tres pasadas seguidas en verde |
| `pnpm type-check`, `pnpm lint`, `pnpm build` | Correctos |
| Responsive | Sin overflow a 320, 768 y 1024 (E2E); capturas inspeccionadas a 320, 390, 768, 1024 y 1440 |

Las evidencias locales están en `artifacts/redesign-6111/`:

- `antes/` y `despues/`: capturas.
- `revision/index.html`: página de revisión con veredicto, comentario, capturas pegadas y exportación a JSON.
- `logs/`: registros de las pruebas.
- `perf-despues.json`: medidas de carga de imágenes.
- `local-resources.json`: recursos locales abiertos.

## Límites

- La suscripción push real no existe en Chromium headless. Se probó la recepción y el enlace con CDP y el mensaje de error del interruptor; falta probar en un móvil.
- La instalación en iOS y Android está pendiente de un dispositivo real.

## Revisión del propietario (04/12/2026)

Veredictos en `artifacts/redesign-6111/revision/veredictos-2026-12-04.json`: todo aprobado salvo el
correo del amigo invisible. Aplicado en esta rama:

- Se integró `feat/secret-santa` (PR #4) con merge y se adaptó al rediseño: pestaña Amigo,
  tarjeta en el inicio, paso en la visita guiada, tutorial y novedades.
- Correo del sorteo (`supabase/templates/secret-santa.html`): icono nuevo y novedades de la app,
  sin el nombre del destinatario.
- Mi carta: tarjeta con spinner y texto por acción (`src/components/ui/busy.tsx`), como la app
  Publicaciones, y spinner propio en cada foto de producto.
- Deseos: título y enlace obligatorios en el formulario y en la API (`giftError(..., requireUrl)`),
  también al editar. Los regalos sorpresa mantienen el enlace opcional.
- Administración, Acceso, Recuperar acceso y Elegir contraseña más compactos; alta de miembros en
  una ventana.

Validación sobre la versión final: unitarias 21/21, base de datos 5/5, E2E 18/18 (`next dev`),
imágenes 5/5, PWA 3/3 (build de producción), tipos, lint y build. Registros en
`artifacts/redesign-6111/logs-v2/`, capturas en `artifacts/redesign-6111/despues-v2/` y segunda
ronda de revisión en `artifacts/redesign-6111/revision-2/index.html`.

La ronda 2 se aprobó entera el 04/12/2026 sin comentarios
(`artifacts/redesign-6111/revision-2/veredictos-2026-12-04-r2.json`).

## Publicación (04/12/2026)

Autorizada por el propietario («Publicar todo ahora»). Sin sorteo real ni correos.

- Supabase alojado `vxirigqzqixsihyunazf`: migraciones `christmas_planner_007_app_experience` y
  `christmas_planner_008_secret_santa` con `apply_migration`. Comprobado: RLS activo en las cinco
  tablas nuevas, sin permisos de `anon`/`authenticated` en tablas ni funciones, columnas
  `seen_release` y `tour_completed_at`, bucket privado `christmas-product-previews`. Advisors:
  solo el aviso informativo «RLS sin políticas», intencionado (acceso exclusivo del servidor).
- Email-service: plantilla `christmas-planner/secret-santa-draw` v1, previsualizada antes de guardar
  (`artifacts/redesign-6111/publicacion/correo-plantilla-final.html`).
- PR #3 mergeada en `main` (`e6915df`); la PR #4 quedó marcada como mergeada al entrar sus commits.
  Vercel desplegó en verde.
- Producción comprobada sin sesión: manifest, service worker, iconos y arte, 401/403 de las APIs
  nuevas, origen ajeno rechazado y acceso en móvil y escritorio sin errores ni desbordamiento
  (`artifacts/redesign-6111/publicacion/prod-check.json` y capturas `prod-login-*.png`).

## Siguiente acción

1. Claves VAPID añadidas en Vercel (producción) el 04/12/2026; la privada como sensible, solo en
   Vercel. Si se regenera, los dispositivos tendrán que volver a activar los avisos.
2. Sorteo 2026 hecho el 04/12/2026 por orden del propietario (ver
   [amigo-invisible.md](amigo-invisible.md#sorteo-2026)).
3. Probar instalación y avisos en un móvil real.
