import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Art, type ArtName } from '@/components/ui/art'
import { HelpSignedIn } from './HelpSignedIn'
import { RELEASE } from '@/lib/release'

const tutorials: { id: string; art: ArtName; title: string; intro: string; steps: string[]; note: string }[] = [
  { id: 'acceso', art: 'secreto', title: 'Entrar en tu Navidad', intro: 'El acceso está reservado a los miembros de la familia.', steps: ['Introduce el email autorizado y tu contraseña en la pantalla de acceso.', 'Si es tu primer acceso o has olvidado la contraseña, usa Crear o recuperar contraseña. Introduce el email de tu carta y abre el enlace que recibirás para elegir tu contraseña.', 'Usa Salir cuando termines en un dispositivo compartido: en el móvil está al final de Mi cuenta y en el ordenador, en la cabecera.'], note: 'Tener una carta existente no crea automáticamente una contraseña. Puedes crear tu contraseña desde Crear o recuperar contraseña sin perder tu carta.' },
  { id: 'app', art: 'instalar', title: 'Instalar la app', intro: 'Christmas Planner se puede usar como una app más de tu móvil o tu ordenador.', steps: ['En Android o en Chrome del ordenador, pulsa Instalar en el aviso del inicio o en Mi cuenta, apartado La app.', 'En iPhone o iPad, abre la web en Safari, pulsa Compartir y después Añadir a pantalla de inicio.', 'Ábrela desde el icono del regalo: se abre a pantalla completa y entra directamente en tu familia.', 'Para ver lo último, desliza hacia abajo desde arriba de cualquier pantalla y suelta cuando aparezca Suelta para actualizar.', 'Las fotos de los regalos y de la familia se guardan en el dispositivo, así que al volver a una pantalla aparecen al instante. Al salir de tu cuenta se borran.'], note: 'Sin conexión verás un aviso hasta que vuelva la red. Los datos de tu familia no se guardan en el dispositivo; solo las imágenes.' },
  { id: 'familia', art: 'familia', title: 'Explorar la familia y organizar regalos', intro: 'Familia es tu punto de partida.', steps: ['Abre Familia para ver las personas de tu grupo y cuántos días faltan para Nochebuena.', 'Selecciona a alguien para consultar su carta, sus prioridades y sus tallas de pie, parte de arriba y parte de abajo.', 'Pulsa Me lo pido en un deseo disponible para encargarte de ese regalo, o Asignar a otro si lo regala alguien que no usa la app.', 'Despliega Mis regalos asignados en el inicio para consultar lo que tienes pendiente. Puedes quitar una asignación si cambias de idea.'], note: 'La persona que recibe el regalo nunca ve quién lo ha elegido. Los demás ven su disponibilidad; cada persona reconoce sus propias asignaciones.' },
  { id: 'carta', art: 'carta', title: 'Escribir y editar tu carta', intro: 'Ayuda a tu familia a acertar sin perder la sorpresa.', steps: ['En Mi carta, pulsa Añadir deseo. En el móvil es el botón verde de abajo; se abre una hoja con el formulario.', 'Escribe un título claro y pega el enlace del producto (http o https): los dos son obligatorios. Añade si quieres detalles de talla o color.', 'Elige prioridad baja, media o alta y pulsa Añadir a mi carta. Mostraremos la imagen del producto automáticamente, también con enlaces cortos de Amazon.', 'Usa el lápiz para editar un deseo y la papelera para eliminarlo con confirmación. Al eliminarlo también desaparece su asignación.'], note: 'Tu carta muestra tus deseos, sin revelar si te los han asignado ni quién los regalará. Un título admite hasta 120 caracteres, los detalles 2.000 y un enlace 2.048.' },
  { id: 'sorpresas', art: 'regalo', title: 'Preparar un regalo sorpresa', intro: 'También puedes regalar algo que no está en su carta.', steps: ['Pulsa Regalo sorpresa en el inicio, o Crear regalo sorpresa al final de la carta de otra persona.', 'Elige el destinatario si hace falta, añade un título y los detalles necesarios.', 'Pulsa Crear regalo y consúltalo en Mis regalos asignados.', 'Si cambias de idea, elimínalo desde Mis regalos asignados o desde su carta.'], note: 'Los regalos sorpresa se ocultan a su destinatario. No se envían avisos de asignación que puedan desvelarlos.' },
  { id: 'amigo-invisible', art: 'amigo-invisible', title: 'Amigo invisible', intro: 'El sorteo se hace dentro de la app y cada persona solo ve a quién le regala.', steps: ['Cuando se haga el sorteo recibirás un aviso en la campana y un correo.', 'Abre Amigo en la navegación o la tarjeta Amigo invisible del inicio.', 'Comprueba que nadie mira tu pantalla y pulsa Descubrir a quién le regalo. Pulsa Ocultar cuando termines.', 'Pulsa Ver su carta para consultar sus deseos. Si eliges uno, pulsa Me lo pido para que nadie lo repita.', 'Consulta el presupuesto y la fecha de entrega en la misma pantalla.'], note: 'Nadie ve el reparto completo, tampoco el administrador: cada persona solo conoce a quién regala. El correo no incluye el nombre de tu amigo invisible.' },
  { id: 'cuenta', art: 'cuenta', title: 'Cuidar tu cuenta', intro: 'Tu perfil, tus tallas, tu foto y tus preferencias, en un solo lugar.', steps: ['Abre Mi cuenta desde la navegación o tocando tu foto en la cabecera.', 'Actualiza tu nombre y pulsa Guardar perfil.', 'En Tus tallas, escribe tu número de pie y tus tallas de la parte de arriba y de abajo y pulsa Guardar tallas. Son obligatorias: si falta alguna, la app te las pide al entrar.', 'Sube una foto JPG, PNG, WebP o GIF de hasta 2 MB. Revisa la vista previa y pulsa Guardar foto: aparecerá en la cabecera y en la familia.', 'Para cambiar la contraseña, escribe la actual, una nueva de al menos 12 caracteres y repítela.'], note: 'El email se gestiona con el administrador para mantener el acceso vinculado a la persona correcta.' },
  { id: 'avisos', art: 'campana', title: 'Avisos, móvil y correo', intro: 'Entérate de los nuevos deseos sin revelar las sorpresas.', steps: ['Abre la campana para ver los deseos nuevos de tu familia. El número indica cuántos no has leído.', 'Pulsa un aviso para abrir la carta correspondiente; el punto de la derecha lo marca como leído o no leído.', 'Pulsa Marcar todas como leídas para ponerte al día de una vez.', 'Cuando publicamos una versión nueva recibes el aviso Nueva versión de Christmas Planner; al pulsarlo verás las novedades.', 'En Mi cuenta, apartado Avisos, activa Avisos en este dispositivo para recibirlos en el móvil o el ordenador. El navegador te pedirá permiso.', 'En el mismo apartado puedes activar o desactivar los avisos por email y pulsar Guardar cambios.'], note: 'En iPhone, los avisos en el dispositivo necesitan la app instalada en la pantalla de inicio. Nadie recibe avisos de quién ha reservado un regalo, y un error de envío no elimina el deseo guardado.' },
  { id: 'visita', art: 'tour', title: 'Novedades y visita guiada', intro: 'Cada versión nueva se presenta sola la primera vez que entras.', steps: ['Al entrar tras una actualización verás el panel de novedades. Pulsa Entendido para cerrarlo.', 'Pulsa Hacer la visita guiada para recorrer la familia, tu carta, el amigo invisible, los avisos, tu cuenta y la ayuda.', 'Avanza con Siguiente, vuelve con Atrás o pulsa Saltar cuando quieras.', 'Puedes volver a abrir las novedades o la visita desde esta página o desde Mi cuenta.'], note: 'La visita no cambia nada de tu carta ni de tus regalos.' },
  { id: 'administracion', art: 'admin', title: 'Administrar la familia', intro: 'Esta pantalla está disponible únicamente para el administrador.', steps: ['Abre Admin para consultar los miembros de la familia.', 'Pulsa Añadir miembro y escribe el nombre y el email de la nueva persona. Esto autoriza su carta. La persona podrá elegir su contraseña desde Crear o recuperar contraseña en el acceso.', 'Usa el sobre para preparar la invitación, el lápiz para editar y la papelera para eliminar.', 'Eliminar a una persona también elimina su carta y sus relaciones de regalos: revisa la confirmación antes de continuar.', 'En Amigo invisible, arriba del todo, elige participantes, las parejas que no deben regalarse entre sí, el presupuesto y la fecha. Pulsa Hacer el sorteo para sortear y avisar a todos.', 'Si hay que cambiar algo después, usa Repetir el sorteo: se borra el reparto y, al volver a sortear, se avisa de nuevo.'], note: 'Cada persona elige su contraseña desde el enlace que recibe en su email autorizado. No compartas contraseñas en el grupo familiar.' },
]

const history = ['Amigo invisible, app instalable, avisos en el móvil, fotos guardadas, diseño renovado y visita guiada.', 'Imágenes automáticas en los regalos con enlace, también desde Amazon.', 'Acceso privado con email y contraseña.', 'Perfil editable, foto, cambio de contraseña y preferencias de correo.', 'Validación de títulos, detalles y enlaces, y avisos con estados de error claros.']

export default function HelpPage() {
  return (
    <div className="min-h-dvh">
      <Header />
      <main id="main-content" className="page">
        <section className="hero mb-6">
          <div className="relative z-[1] flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-[#e2c991]">Un poco de ayuda, mucha ilusión</p>
              <h1 className="mt-2">Todo listo para tu Navidad.</h1>
              <p className="mt-2 max-w-xl text-sm">Tutoriales de cada pantalla y las novedades de Christmas Planner.</p>
            </div>
            <Art name="ayuda" size={88} className="hidden shrink-0 min-[380px]:block" />
          </div>
        </section>
        <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-10">
          <nav aria-label="Índice del manual" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0">
            {[{ id: 'novedades', title: 'Novedades' }, ...tutorials].map(t => <Link key={t.id} href={`#${t.id}`} className="chip chip-muted min-h-10 shrink-0 whitespace-nowrap lg:rounded-xl lg:bg-transparent lg:px-3">{t.title}</Link>)}
          </nav>
          <div className="min-w-0 space-y-4">
            <section id="novedades" className="surface scroll-mt-24 p-5">
              <p className="eyebrow text-christmas-green">{RELEASE.date}</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-christmas-green-dark">{RELEASE.title}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {RELEASE.items.map(item => (
                  <li key={item.title} className="flex items-start gap-3 rounded-2xl bg-[var(--surface-2)] p-3">
                    <Art name={item.art as ArtName} size={44} />
                    <span><span className="block font-semibold">{item.title}</span><span className="text-sm text-muted">{item.text}</span></span>
                  </li>
                ))}
              </ul>
              <HelpSignedIn />
              <details className="mt-4 text-sm">
                <summary className="min-h-11 cursor-pointer content-center font-semibold text-christmas-green">Versiones anteriores</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">{history.map(h => <li key={h}>{h}</li>)}</ul>
              </details>
            </section>
            {tutorials.map(t => (
              <section id={t.id} key={t.id} className="surface scroll-mt-24 p-5">
                <h2 className="flex items-center gap-3 text-lg font-bold text-christmas-green-dark"><Art name={t.art} size={40} />{t.title}</h2>
                <p className="mt-2 text-sm text-muted">{t.intro}</p>
                <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-christmas-green">{t.steps.map(step => <li key={step} className="pl-1">{step}</li>)}</ol>
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-[var(--gold-tint)] p-4 text-sm leading-relaxed text-christmas-green-dark"><Art name="consejo" size={24} className="shrink-0" />{t.note}</p>
              </section>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
