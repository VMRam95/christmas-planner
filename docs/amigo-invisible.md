# Amigo invisible (diciembre 2026)

Sorteo anual dentro de la app. Cada participante ve solo a quién le regala; nadie,
tampoco el administrador, ve el reparto completo.

## Funcionamiento

- **Administración** (`/admin`, tarjeta «Amigo invisible»): participantes (al menos 3),
  parejas que no se regalan entre sí, presupuesto y fecha opcionales. «Hacer el sorteo»
  guarda, sortea y avisa. «Repetir el sorteo» borra el reparto y vuelve a borrador.
- **Miembro** (`/amigo-invisible`, enlazado desde la navegación y el inicio): estados
  pendiente, no participa, oculto y revelado bajo demanda, con enlace a la carta.
- **Temporada:** el año en curso; en enero, el anterior.
- **Sorteo:** `src/lib/secret-santa.ts`, barajado con `crypto.randomInt` y backtracking
  que respeta exclusiones. Si no hay reparto posible responde 422 sin guardar nada.

## Privacidad

- Tablas `secret_santa_*` (migración `supabase/migrations/008_secret_santa.sql`) con RLS
  y sin permisos para `anon` ni `authenticated`; las funciones de guardado solo las
  ejecuta `service_role`. Restricciones en base: nadie se regala a sí mismo y cada
  persona recibe un solo regalo.
- `GET /api/secret-santa` devuelve solo la fila propia. `GET /api/admin/secret-santa`
  devuelve la configuración, nunca asignaciones.
- La campana y el correo no incluyen el nombre del destinatario, así que buzones y
  registros del email-service no revelan el reparto.
- Límite: el propietario de la base de datos puede consultar las tablas directamente.

## Avisos

Campana para todos los participantes y, con `EMAIL_DELIVERY_ENABLED=true`, correo con la
plantilla `christmas-planner/secret-santa-draw` (variables `to_name`, `year`, `budget`,
`exchange_date`, `link`, `app_url`; asunto «Ya tienes amigo invisible»). La copia local
está en `supabase/templates/secret-santa.html` y la usa el adaptador
`scripts/local-email-service.mjs`.

## Publicación (pendiente de autorización)

1. Aplicar la migración 008 en el Supabase alojado.
2. Crear la plantilla `christmas-planner/secret-santa-draw` con el MCP `email-templates`
   a partir de la copia local (previsualizada sin guardar el 04/12/2026).
3. Mergear a `main` (Vercel despliega) y hacer el sorteo real desde `/admin`.

## Validación local (04/12/2026)

Stack aislado `christmas-planner-redesign-6111`, usuarios sintéticos y Mailpit.
`pnpm test`, `pnpm test:db`, `pnpm type-check`, `pnpm lint`, `pnpm build`,
`pnpm seed:local && pnpm test:e2e` (16/16) y `pnpm test:product-images:e2e` (5/5) en
verde. Registros en `artifacts/secret-santa-6116/logs/` y capturas en
`artifacts/secret-santa-6116/e2e/` (no versionados). El E2E `tests/secret-santa.spec.ts`
cubre permisos, origen, exclusiones imposibles, privacidad de cada respuesta, la
permutación completa, campana, correos en Mailpit sin el nombre, bloqueo tras sortear,
revelado en móvil y escritorio y repetición.
