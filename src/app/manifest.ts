import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CitaFuego',
    short_name: 'CitaFuego',
    description: 'Personas reales. Conexiones reales.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    orientation: 'portrait-primary',
    categories: ['social', 'lifestyle'],
    icons: [{ src: '/flame-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }],
  };
}
