// Shared by the "Novedades" panel, /help and the tour. Bump `id` whenever a release changes a flow.
export const RELEASE = {
  id: '2026-12-app',
  date: 'Diciembre 2026',
  title: 'Amigo invisible y Christmas Planner como app',
  items: [
    { art: 'amigo-invisible', title: 'Amigo invisible', text: 'El sorteo se hace en la app y avisa por la campana y por correo. Solo tú ves a quién le regalas.' },
    { art: 'instalar', title: 'Instálala en tu móvil', text: 'Añádela a tu pantalla de inicio y ábrela como cualquier otra app, sin barra del navegador.' },
    { art: 'campana', title: 'Avisos en el móvil', text: 'Activa las notificaciones en Mi cuenta y entérate al momento cuando alguien añade un deseo.' },
    { art: 'reloj', title: 'Mucho más rápida', text: 'Las fotos de los regalos y de la familia se guardan: al volver a una pantalla aparecen al instante.' },
    { art: 'regalo', title: 'Diseño renovado', text: 'Pantallas pensadas para el móvil, tu foto en la cabecera y un arte navideño propio.' },
    { art: 'tour', title: 'Visita guiada', text: 'Un recorrido corto te enseña dónde está cada cosa. Puedes repetirlo cuando quieras desde Ayuda.' },
  ],
} as const
