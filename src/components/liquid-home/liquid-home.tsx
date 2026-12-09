import Link from 'next/link';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { LiquidStage } from './liquid-stage';
import { liquidMedia } from '../brand-media/media-config';
import styles from './liquid-home.module.css';

const modules:{name:string;detail:string;icon:InterfaceIconName;href:string}[]=[
  {name:'Amigo Secreto',detail:'Organiza un intercambio de regalos.',icon:'gift',href:'/gifts/amigo-secreto'},
  {name:'Calendario',detail:'Crea un calendario con tus fotos.',icon:'calendar',href:'/shop/calendario-personalizado'},
  {name:'Tarjetas',detail:'Diseña algo personal para compartir.',icon:'canvas',href:'/gifts/canvas'},
  {name:'Carta Astral',detail:'Explora el cielo del día en que naciste.',icon:'orbit',href:'/astro/carta-natal'},
];

export function LiquidHome({standalone=false}:{standalone?:boolean}){
  const Heading=standalone?'h1':'h2';
  return <div className={styles.intro}>
    <section className={styles.hero} data-liquid-hero aria-labelledby="liquid-title">
      <div className={styles.copy}>
        <Heading id="liquid-title">TU VIDA,<br/>TUS REGLAS<span>.</span></Heading>
        <p>Productos digitales, regalos, astrología y herramientas creativas. Tu espacio personal, cuando tú lo decidas.</p>
        <Link className={styles.cta} href="/explorar" prefetch={false}>EXPLORA AHORA <InterfaceIcon name="external"/></Link>
      </div>
      <LiquidStage media={liquidMedia}/>
      <a href="#herramientas-destacadas" aria-label="Bajar a las herramientas destacadas" className={styles.down}>↓</a>
    </section>
    <section className={styles.features} id="herramientas-destacadas" aria-labelledby="feature-title">
      <div className="cf:flex cf:flex-wrap cf:items-center cf:justify-between cf:gap-3"><h2 id="feature-title">Hazlo a tu manera<span>.</span></h2>
        <Link className={styles.holidayLink} href="/gifts/navidad" prefetch={false}>Explorar Navidad <InterfaceIcon name="external"/></Link></div>
      <div className={styles.cards}>
        {modules.map(item=><Link href={item.href} key={item.name} className={styles.card} prefetch={false}>
          <span className={styles.icon}><InterfaceIcon name={item.icon}/></span>
          <span><strong>{item.name}</strong><small>{item.detail}</small></span>
          <InterfaceIcon name="external"/>
        </Link>)}
      </div>
    </section>
  </div>;
}
