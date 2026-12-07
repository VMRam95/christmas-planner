# Tallas, aviso de versión nueva y deslizar para actualizar

Cada miembro indica su número de pie y sus tallas de la parte de arriba y de abajo. Quien le
regala las ve en su carta (`/family/<id>`, bloque «Sus tallas»).

## Comportamiento

- Columnas `shoe_size`, `top_size` y `bottom_size` en `christmas_planner.users`
  (migración `supabase/migrations/009_member_sizes.sql`): texto libre de 1 a 20 caracteres
  (`42`, `42,5`, `M`, `40`, `8 años`), nulas para los miembros existentes.
- Obligatorias: mientras falte alguna, la cabecera muestra el diálogo «Tus tallas», sin botón de
  cerrar ni Escape; solo deja guardar o salir. Las novedades se abren después.
- Se editan en Mi cuenta → «Tus tallas». `PUT /api/profile` acepta el nombre, las tres tallas o
  ambos; las tallas solo juntas y validadas con `sizesError` (`src/lib/validation.ts`).
- Las ven todos los miembros de la familia (`/api/users`). No revelan nada de los regalos.
- Ayuda (tutoriales App, Familia, Cuenta y Avisos), visita guiada y novedades
  (`RELEASE.id = 2026-12-tallas`) actualizadas.

## Aviso de versión nueva

- Al cambiar `RELEASE.id` (`src/lib/release.ts`), la primera petición con sesión a
  `/api/notifications` tras el despliegue reclama la versión en `christmas_planner.release_notices`
  (migración `010_release_notices.sql`, solo `service_role`) y crea para cada miembro el aviso
  «Nueva versión de Christmas Planner» en la campana y en sus dispositivos con avisos activados
  (`src/lib/release-notice.ts`). La clave primaria impide repetirlo.
- Las previsualizaciones de Vercel (`VERCEL_ENV` distinto de `production`) no avisan: comparten base.
- El panel de novedades sigue abriéndose solo la primera vez que cada miembro entra.

## Deslizar para actualizar

- `PullToRefresh` (cabecera, todas las pantallas): en pantallas táctiles, arrastrar hacia abajo
  desde arriba muestra «Desliza para actualizar»; a partir de 70 px, «Suelta para actualizar» y al
  soltar recarga la página. No actúa con un diálogo abierto, sobre campos de texto ni con la
  página desplazada. `overscroll-behavior-y: none` sustituye el gesto nativo del navegador, que
  la app instalada no tiene.

## Validación (07/12/2026)

Stack aislado `christmas-planner-tallas-6191` (workdir `artifacts/tallas/stack`, sin versionar) y
usuarios sintéticos. Unitarias 22/22, base de datos 5/5, E2E 21/21 en dos pasadas (gestos táctiles
reales con CDP), imágenes 5/5, PWA 3/3 sobre la build de producción, tipos, lint y build. Capturas
en `artifacts/tallas/`. El arrastre en un móvil físico y el push real quedan por comprobar en
dispositivo.

Corregido de paso: `useApi` marcaba como cargada una URL recién disponible durante un render, y la
carta de un familiar montaba los deseos, los cambiaba por el esqueleto y los volvía a montar.

## Publicación

1. Aplicar `009_member_sizes.sql` y `010_release_notices.sql` en el Supabase alojado
   (`vxirigqzqixsihyunazf`) con `apply_migration` **antes** de mergear: sin las columnas, el
   diálogo obligatorio no puede guardar y bloquearía a todos.
2. Mergear la PR en `main`; Vercel despliega.
3. La primera visita tras el despliegue avisa a todos (campana y móvil). Al entrar, cada miembro
   verá el diálogo de tallas y después las novedades.

## Publicación (07/12/2026)

Autorizada por el propietario («adelante con todo»).

- Supabase alojado `vxirigqzqixsihyunazf`: migraciones `christmas_planner_009_member_sizes` y
  `christmas_planner_010_release_notices` con `apply_migration`. Comprobado: tres columnas nuevas en
  `users`, `release_notices` con RLS y sin permisos de `anon`/`authenticated`. Advisors: solo el
  aviso informativo «RLS sin políticas», intencionado.
- PR #8 mergeada en `main` (`c0b4f5c`); Vercel desplegó en verde
  (`christmas-planner.vercel.app`).
- Producción sin sesión: `/`, `/help`, manifest y service worker 200; novedades nuevas visibles;
  `/api/notifications`, `/api/users` y `PUT /api/profile` 401; origen ajeno 403; móvil y escritorio
  sin errores de consola ni desbordamiento (`artifacts/tallas/prod-novedades-*.png`).
- El aviso «Nueva versión» se envía con la primera visita con sesión de un familiar; al publicar,
  `release_notices` estaba vacía y ningún miembro tenía aún sus tallas.

Pendiente: comprobar en un móvil real el gesto y la llegada del push.
