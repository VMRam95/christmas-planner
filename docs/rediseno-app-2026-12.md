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

## Siguiente acción

1. El propietario revisa `artifacts/redesign-6111/revision/index.html` y exporta el JSON.
2. Se aplican sus comentarios en esta rama y se abre o actualiza la PR contra `main`.
3. Para publicar hace falta autorización expresa: migración 007 en el proyecto alojado, claves VAPID de producción y merge.
4. Fase 2, en una tarea aparte: sorteo del amigo invisible en la app. Faltan decisiones del propietario sobre participantes, exclusiones, presupuesto y fecha.
