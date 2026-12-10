import type {Metadata} from 'next';
import {PhotoRestoration} from '@/components/local-tools/photo-restoration';
import {publicMetadata} from '@/lib/seo';
export const metadata:Metadata=publicMetadata({title:'Restaurar fotos antiguas · Mejora y comparación',description:'Recupera fotos antiguas con el motor local CitaFuego Restore: reducción de ruido, reparación de marcas finas y mejora de detalles sin subir imágenes.',path:'/tools/restaurar-fotos'});
export default function Page(){return <main><PhotoRestoration/></main>;}
