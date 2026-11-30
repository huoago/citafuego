export type PublicFeature = {
  slug: string;
  label: string;
  eyebrow: string;
  title: string;
  summary: string;
  icon: string;
  bullets: string[];
  detail: string;
  productHref?: string;
  productLabel?: string;
};

export const publicFeatures: PublicFeature[] = [
  {
    slug: '/explorar',
    label: 'Directorio',
    eyebrow: 'Directorio público',
    title: 'Descubre personas, historias y estilos de vida.',
    summary: 'Perfiles personales públicos por ciudad, distrito e intereses, con fotos revisadas y privacidad controlada.',
    icon: '♥',
    bullets: ['Ciudad y distrito', 'Intereses y verificación', 'Fotos revisadas', 'Solo perfiles aprobados'],
    detail: 'CitaFuego publica únicamente perfiles personales que superaron la revisión de contenido. No hay precios por hora, contactos transaccionales ni anuncios de servicios.',
    productHref: '/explorar',
    productLabel: 'Abrir directorio',
  },
  {
    slug: '/perfiles-destacados',
    label: 'Destacados',
    eyebrow: 'Perfiles destacados',
    title: 'Páginas promocionadas y verificadas con datos reales.',
    summary: 'La insignia Destacado solo aparece mientras la promoción está activa; la verificación siempre corresponde a una revisión real.',
    icon: '★',
    bullets: ['Promoción de 7 días', 'Verificación real', 'Sin garantías de visitas', 'Pago único'],
    detail: 'La promoción sube el peso del perfil dentro de candidatos compatibles, sin saltar filtros, bloqueos ni controles de seguridad.',
    productHref: '/perfiles-destacados',
    productLabel: 'Ver destacados',
  },
  {
    slug: '/boost',
    label: 'Promocionar',
    eyebrow: 'Impulso de perfil',
    title: 'Perfil destacado – 7 días por US$1.99.',
    summary: 'Pago único, sin renovación automática y sin promesas de likes ni matches.',
    icon: '⚡',
    bullets: ['168 horas de prioridad', 'Pago único', 'Sin renovación automática', 'Estadísticas reales'],
    detail: 'La promoción solo se ofrece donde hay suficientes personas activas compatibles. Nunca vendemos resultados garantizados.',
    productHref: '/boost',
    productLabel: 'Activar impulso',
  },
  {
    slug: '/invite',
    label: 'Invitar',
    eyebrow: 'Invita y gana',
    title: 'Invita a un amigo y gana 3 días de visibilidad.',
    summary: 'Cada invitación válida y revisada otorga 72 horas de promoción gratuita, con límites mensuales.',
    icon: '✉',
    bullets: ['72 horas por invitación válida', 'Revisión de 24 horas', 'Máximo 5 por mes', 'Sin auto-invitaciones'],
    detail: 'Solo cuentan registros nuevos con uso real del sitio. Las cuentas repetidas y las auto-invitaciones no generan recompensa.',
    productHref: '/invite',
    productLabel: 'Invitar ahora',
  },
  {
    slug: '/verificacion',
    label: 'Verificación',
    eyebrow: 'Verified & Safety',
    title: 'Verificación real sin publicar tus documentos.',
    summary: 'La verificación de persona real usa una selfie privada revisada por Trust & Safety. No solicitamos DNI ni pasaporte para esta verificación.',
    icon: '✓',
    bullets: ['Selfie privada y revisión humana', 'Nunca se publica en tu perfil', 'Sin DNI ni pasaporte', 'Reporte y bloqueo'],
    detail: 'La selfie de verificación vive en almacenamiento privado separado de las fotos sociales y solo puede mostrarse temporalmente al equipo autorizado de revisión.',
    productHref: '/safety',
    productLabel: 'Centro de seguridad',
  },
  {
    slug: '/stories-info',
    label: 'Stories',
    eyebrow: 'Stories 24 h',
    title: 'Comparte momentos con una audiencia bajo tu control.',
    summary: 'Stories de 24 horas con niveles de visibilidad, medios privados y controles de acceso.',
    icon: '○',
    bullets: ['24 horas de visibilidad', 'Audiencia configurable', 'Foto o video', 'Bloqueo invalida acceso'],
    detail: 'Las Stories visibles se filtran por audiencia, estado de cuenta y bloqueos. El contenido expirado deja de aparecer en el feed activo.',
    productHref: '/stories',
    productLabel: 'Abrir Stories',
  },
  {
    slug: '/blog-info',
    label: 'Blog',
    eyebrow: 'Personal Blog',
    title: 'Comparte intereses y estilo de vida.',
    summary: 'Publicaciones con fotos o video, likes, comentarios, guardados y privacidad por audiencia.',
    icon: '✎',
    bullets: ['Fotos y video', 'Likes y comentarios', 'Guardados y @menciones', 'Audiencia configurable'],
    detail: 'El Blog es contenido social persistente y separado del directorio. Cada publicación conserva sus propias reglas de visibilidad y moderación.',
    productHref: '/blog',
    productLabel: 'Abrir Blog',
  },
  {
    slug: '/seguridad-privacidad',
    label: 'Seguridad',
    eyebrow: 'Safety + Privacy',
    title: 'La confianza forma parte de la arquitectura del producto.',
    summary: '18+, ubicación aproximada, almacenamiento privado, moderación, bloqueo y reportes.',
    icon: '◇',
    bullets: ['Solo adultos 18+', 'Sin ubicación exacta pública', 'Acceso privado por RLS', 'Bloqueo y reporte inmediatos'],
    detail: 'CitaFuego aplica controles de acceso en las superficies sensibles y combina bloqueo inmediato del usuario con clasificación automática de reportes y revisión humana para casos de riesgo.',
    productHref: '/safety',
    productLabel: 'Centro de seguridad',
  },
];

export function getPublicFeature(slug: string) {
  return publicFeatures.find((feature) => feature.slug === slug);
}
