import Link from 'next/link';
import { MemoryBookStudio } from '@/components/gifts/memory-book-studio';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { InteriorIntro } from '@/components/public/interior-intro';
import '../creative.css';

const path = '/gifts/album';
const title = 'Crea un álbum digital de recuerdos';
const description = 'Combina mensajes y fotos autorizadas en un álbum gratuito. Descarga un PDF A4 con portada, páginas numeradas y contraportada, o imágenes para compartir.';
export const metadata = publicMetadata({ title, description, path });
const schema = { '@context': 'https://schema.org', '@type': 'WebApplication', name: title, description, url: absoluteUrl(path),
  applicationCategory: 'DesignApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: 0, priceCurrency: 'PEN' } };

export default function AlbumPage() {
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    <InteriorIntro theme="studio" title={title} description={description} back={{href:'/gifts',label:'Regalos'}}/>
    <p>Escribe o pega los mensajes que quieras incluir y elige un tema. Las fotos se procesan en tu navegador. Cada página se puede revisar antes de descargarla.</p>
    <MemoryBookStudio />
    <h2>¿Qué mensajes puedo incluir?</h2>
    <p>Usa mensajes que ya se pueden compartir y para los que tienes permiso. Un álbum no abre casillas bloqueadas ni recupera resultados privados de Amigo Secreto.</p>
    <p><Link href="/gifts/crear">Calendario con amigos</Link> · <Link href="/gifts/canvas">Estudio Canvas</Link></p>
  </main>;
}
