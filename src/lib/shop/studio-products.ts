export const DESIGN_EDITIONS = [
  { sku: 'STUDIO_CARD', slug: 'tarjeta-edicion-unica', name: 'Tarjeta de edición única', occasion: 'Una dedicatoria', priceMinor: 399 },
  { sku: 'STUDIO_POSTER', slug: 'poster-edicion-unica', name: 'Póster de edición única', occasion: 'Un recuerdo', priceMinor: 599 },
  { sku: 'STUDIO_INVITATION', slug: 'invitacion-edicion-unica', name: 'Invitación de edición única', occasion: 'Una celebración', priceMinor: 599 },
] as const;

export const STUDIO_VIDEO = 'STUDIO_SEEDANCE_VIDEO';
export const STUDIO_MUSIC = 'STUDIO_SUNO_SONG';
export const isDesignEdition = (sku: string) => DESIGN_EDITIONS.some((edition) => edition.sku === sku);
export const isStudioMedia = (sku: string) => sku === STUDIO_VIDEO || sku === STUDIO_MUSIC;
