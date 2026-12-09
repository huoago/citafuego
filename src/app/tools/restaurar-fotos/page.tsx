import type {Metadata} from 'next';
import {PhotoRestoration} from '@/components/local-tools/photo-restoration';
import {publicMetadata} from '@/lib/seo';
export const metadata:Metadata=publicMetadata({title:'Restaurar fotos antiguas · Mejora y comparación',description:'Mejora tus recuerdos con contraste, reducción de ruido y nitidez local. Compara el antes y el después. Restauración facial CodeFormer sujeta a disponibilidad.',path:'/tools/restaurar-fotos'});
export default function Page(){return <main><PhotoRestoration/></main>;}
