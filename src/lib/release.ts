// Shared by the "Novedades" panel, /help and the tour. Bump `id` whenever a release changes a flow.
export const RELEASE = {
  id: '2026-12-tallas',
  date: 'Diciembre 2026',
  title: 'Tus tallas y desliza para actualizar',
  items: [
    { art: 'regalo', title: 'Tus tallas', text: 'Indica tu número de pie y tus tallas de arriba y de abajo en Mi cuenta. Tu familia las verá en tu carta para acertar con la ropa y el calzado.' },
    { art: 'reloj', title: 'Desliza para actualizar', text: 'En el móvil, desliza hacia abajo desde arriba de la pantalla y suelta para ver lo último de tu familia.' },
    { art: 'campana', title: 'Aviso de versiones nuevas', text: 'Cuando haya una versión nueva de la app te avisaremos en la campana y en el móvil.' },
  ],
} as const
