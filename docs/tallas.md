# Tallas de cada miembro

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
- Ayuda (tutoriales Familia y Cuenta) y novedades (`RELEASE.id = 2026-12-tallas`) actualizadas.

## Validación (07/12/2026)

Stack aislado `christmas-planner-tallas-6191` (workdir `artifacts/tallas/stack`, sin versionar) y
usuarios sintéticos. Unitarias 22/22, base de datos 5/5, E2E 19/19 en dos pasadas, imágenes 5/5,
PWA 3/3 sobre la build de producción, tipos, lint y build. Capturas en `artifacts/tallas/`.

Corregido de paso: `useApi` marcaba como cargada una URL recién disponible durante un render, y la
carta de un familiar montaba los deseos, los cambiaba por el esqueleto y los volvía a montar.

## Publicación

1. Aplicar `009_member_sizes.sql` en el Supabase alojado (`vxirigqzqixsihyunazf`) con
   `apply_migration` **antes** de mergear: sin las columnas, el diálogo obligatorio no puede
   guardar y bloquearía a todos.
2. Mergear la PR en `main`; Vercel despliega.
3. Al entrar, cada miembro verá el diálogo de tallas y después las novedades.
