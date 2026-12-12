import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CitaFuego',
    short_name: 'CitaFuego',
    description: 'Herramientas gratis, astrología y regalos digitales en tu navegador.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    orientation: 'portrait-primary',
    categories: ['social', 'lifestyle'],
    icons: [
      {src:'/fuego-icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
      {src:'/fuego-icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
    ],
  };
}
