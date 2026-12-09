import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicMetadata } from '@/lib/seo';
import { signs } from '@/lib/immersive/zodiac';
import '../../../immersive-fonts.css';
import styles from '@/components/immersive/immersive.module.css';

export const dynamicParams=false;
export function generateStaticParams() {return signs.map(([sign])=>({sign}));}
export async function generateMetadata({params}:{params:Promise<{sign:string}>}) {
  const key=(await params).sign;
  const sign=signs.find(item=>item[0]===key);
  return sign?publicMetadata({title:sign[1]+' · Signo zodiacal',description:sign[1]+' · '+sign[3]+' · '+sign[5],path:'/astro/signos/'+key}):{};
}
export default async function ZodiacSign({params}:{params:Promise<{sign:string}>}) {
  const key=(await params).sign;
  const entry=signs.find(item=>item[0]===key);
  if(!entry)notFound();
  const [,name,symbol,element,dates,theme,reflection]=entry;
  return <main className={'legalPage '+styles.signPage}>
    <Link href="/#astro-destacados">← Rueda zodiacal</Link>
    <div><span aria-hidden="true">{symbol}</span><h1>{name}</h1><p>{element} · {dates}</p></div>
    <section><h2>{theme}</h2><p>{reflection}</p><p>Fechas orientativas del zodiaco tropical. La hora y la zona de nacimiento pueden cambiar el signo en fechas limítrofes.</p></section>
    <p><Link href="/astro/horoscopo-hoy">Consultar horóscopo diario →</Link></p>
    <nav className={styles.signButtons} aria-label="Otros signos">
      {signs.map(item=><Link key={item[0]} href={'/astro/signos/'+item[0]} aria-current={item===entry?'page':undefined} aria-label={item[1]}>{item[2]}</Link>)}
    </nav>
  </main>;
}
