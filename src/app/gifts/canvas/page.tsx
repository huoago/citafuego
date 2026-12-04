import Link from 'next/link';
import { CanvasStudio } from '@/components/gifts/canvas-studio';
import { DESIGN_EDITIONS } from '@/lib/shop/studio-products';
import { absoluteUrl, publicMetadata } from '@/lib/seo';
import { InteriorIntro } from '@/components/public/interior-intro';
import '../creative.css';

const path = '/gifts/canvas';
const title = 'Estudio Canvas para tarjetas y pósteres';
const description = 'Diseña gratis una tarjeta o un póster con texto, fotos y figuras. Guarda el proyecto en tu navegador y descarga PNG, JPG, WebP o PDF sin cuenta.';
export const metadata = publicMetadata({ title, description, path });
const schema = { '@context': 'https://schema.org', '@type': 'WebApplication', name: title, description,
  url: absoluteUrl(path), applicationCategory: 'DesignApplication', operatingSystem: 'Web',
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'PEN' } };

export default function CanvasPage() {
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    <InteriorIntro theme="studio" title={title} description={description} back={{href:'/gifts',label:'Regalos'}}/>
    <p>Añade una capa y arrástrala. Arrastra el fondo para mover la vista. Selecciona varias capas con Mayús. El área de color marca el espacio que se descarga.</p>
    <CanvasStudio />
    <h2>Encarga un diseño de edición única</h2>
    <ul>{DESIGN_EDITIONS.map((product) => <li key={product.sku}>
      <Link href={'/shop/' + product.slug}>{product.name}</Link>
    </li>)}</ul>
    <h2>¿Dónde queda mi diseño?</h2>
    <p>Tu diseño y tus fotos se quedan en este navegador. Descarga el JSON para abrir el proyecto en otro equipo. El proyecto puede contener las fotos que añadiste.</p>
    <p><Link href="/gifts/tarjetas-navidenas">Tarjetas navideñas</Link> · <Link href="/gifts/album">Álbum de recuerdos</Link></p>
  </main>;
}
