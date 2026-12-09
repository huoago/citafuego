import Link from 'next/link';
import {InterfaceIcon,type InterfaceIconName} from '@/components/interface/icon';
import {HolidayStage} from './holiday-stage';
import {holidayMedia} from '../brand-media/media-config';
import styles from './holiday.module.css';

const entries:{name:string;detail:string;href:string;icon:InterfaceIconName}[]=[
  {name:'Calendario de Adviento',detail:'24 mensajes que se descubren día a día.',href:'/gifts/crear?tpl=advent_christmas_24',icon:'calendar'},
  {name:'Tarjetas navideñas',detail:'Diseña una tarjeta y descárgala gratis.',href:'/gifts/tarjetas-navidenas',icon:'canvas'},
  {name:'Agenda digital',detail:'Descarga tu agenda y prepara el año que viene.',href:'/shop/agenda-digital/descarga',icon:'book'},
];

export function HolidayExperience(){
  return <div className={styles.holiday} data-holiday>
    <section className={styles.hero} aria-labelledby="holiday-title">
      <HolidayStage media={holidayMedia}/>
      <div className={styles.heroCopy}>
        <a className={styles.back} href="/gifts">Regalos <span aria-hidden="true">/</span> Navidad</a>
        <h1 id="holiday-title">Que la luz <em>te encuentre.</em></h1>
        <div className={styles.blessing}>
          <span className={styles.writtenWish} aria-hidden="true">Feliz Navidad</span>
          <p>Para quienes están lejos y quienes tienes cerca. Que esta Navidad haya algo de ti en cada regalo.</p>
          <svg viewBox="0 0 185 22" aria-hidden="true"><path d="M2 17C44 3 85 5 114 8s35 9 69 4" fill="none" stroke="currentColor" strokeWidth="1.4" pathLength="1"/></svg>
        </div>
        <div className={styles.actions}>
          <a className={styles.primary} href="#regalos-navidenos">Ver regalos navideños <InterfaceIcon name="right"/></a>
          <Link className={styles.secondary} href="/shop" prefetch={false}>Productos digitales <InterfaceIcon name="external"/></Link>
        </div>
      </div>
    </section>
    <section className={styles.featured} id="regalos-navidenos" aria-labelledby="holiday-gifts">
      <div className="cf:flex cf:flex-wrap cf:items-end cf:justify-between cf:gap-4">
        <h2 id="holiday-gifts">Regalos con algo de ti.</h2>
        <Link className={styles.secondary} href="/gifts/crear?tpl=advent_christmas_24" prefetch={false}>Crear un regalo gratis <InterfaceIcon name="external"/></Link>
      </div>
      <div className="cf:grid cf:gap-3 cf:md:grid-cols-3">
        {entries.map(entry=><Link key={entry.name} className={styles.feature} href={entry.href} prefetch={false}>
          <InterfaceIcon name={entry.icon}/><span><strong>{entry.name}</strong><small>{entry.detail}</small></span><InterfaceIcon name="external"/>
        </Link>)}
      </div>
    </section>
  </div>;
}
