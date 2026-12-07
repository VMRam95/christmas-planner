# Tallas, aviso de versión nueva y deslizar para actualizar · CAS 6191 — 07/12/2026

Petición del propietario: cada miembro rellena obligatoriamente su número de pie y sus tallas de
la parte de arriba y de abajo, y quien le regala las ve en su carta. Después pidió adaptar
novedades y visita guiada, avisar a todos de cada versión nueva y deslizar para actualizar.
Publicado el 07/12/2026 («adelante con todo»).

- En `main`: PR #8 (`c0b4f5c`) y PR #9 de documentación (`46cb454`). Vercel verde.
- Supabase alojado: migraciones 009 (tallas en `users`) y 010 (`release_notices`, solo servidor).
- Tallas: texto libre de 1 a 20 caracteres; mientras falte alguna, diálogo «Tus tallas» que no se
  puede cerrar (solo guardar o salir). Se editan en Mi cuenta y se ven en «Sus tallas».
- Aviso de versión: al cambiar `RELEASE.id`, la primera visita con sesión tras el despliegue avisa
  una vez a cada miembro (campana y push). Las previsualizaciones de Vercel no avisan.
- Al publicar nadie tenía tallas y el aviso de `2026-12-tallas` aún no se había enviado.
- Pendiente: probar en un móvil real el gesto de deslizar y la llegada del push.

Fuente canónica: [docs/tallas.md](../../docs/tallas.md). Capturas en `artifacts/tallas/`.
