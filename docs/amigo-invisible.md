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

## Publicación (04/12/2026)

Migración 008 aplicada en el Supabase alojado, plantilla `christmas-planner/secret-santa-draw` v1
creada en el email-service y código en `main` (PR #3). Detalle en
[rediseno-app-2026-12.md](rediseno-app-2026-12.md#publicación-04122026). 

## Sorteo 2026

Hecho el 04/12/2026 por orden del propietario: los 5 miembros, sin exclusiones, sin presupuesto
ni fecha. Las claves sensibles de Vercel no se pueden descargar, así que el agente no pudo usar el
botón de `/admin`; replicó su efecto:
- reparto aleatorio calculado dentro de la base de datos (muestreo con rechazo sobre
  `gen_random_uuid()`) y guardado con `save_secret_santa_config` y `save_secret_santa_result`, sin
  devolver nunca las parejas;
- los 5 avisos de la campana con el mismo texto que `notifySecretSantaDraw`;
- correo `christmas-planner/secret-santa-draw` enviado una vez con el cliente de la app: 5 enviados,
  0 fallos (`artifacts/redesign-6111/publicacion/envio-correos-recibo.json`, sin versionar).

Comprobado por recuentos: 5 participantes, 5 asignaciones, 5 regaladores y 5 destinatarios
distintos, ninguno consigo mismo. Para repetirlo: «Repetir sorteo» en `/admin` (vuelve a enviar).

## Validación local (04/12/2026)

Stack aislado `christmas-planner-redesign-6111`, usuarios sintéticos y Mailpit.
`pnpm test`, `pnpm test:db`, `pnpm type-check`, `pnpm lint`, `pnpm build`,
`pnpm seed:local && pnpm test:e2e` (16/16) y `pnpm test:product-images:e2e` (5/5) en
verde. Registros en `artifacts/secret-santa-6116/logs/` y capturas en
`artifacts/secret-santa-6116/e2e/` (no versionados). El E2E `tests/secret-santa.spec.ts`
cubre permisos, origen, exclusiones imposibles, privacidad de cada respuesta, la
permutación completa, campana, correos en Mailpit sin el nombre, bloqueo tras sortear,
revelado en móvil y escritorio y repetición.
