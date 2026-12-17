import { profilesEnabled } from '@/lib/features/profiles';
import Link from 'next/link';
import {InterfaceIcon} from '@/components/interface/icon';
import {FlameCustomizer,StudioRooms,StudioStories} from './studio-experiences';
import {StudioSceneView} from './studio-scene';
import {robots,services} from './studio-content';
import styles from './studio.module.css';

export function FlameStudio(){
  return <div className={styles.studio} data-flame-studio>
    <section className={styles.hero} aria-labelledby="studio-title">
      <StudioSceneView scene="hero" pose="wave"/>
      <div className={styles.starCanopy} aria-hidden="true"/>
      <div className={styles.heroCopy}>
        <h1 id="studio-title">Estudio de CitaFuego</h1>
        <p>Astrología, herramientas gratuitas y un espacio para crear y compartir tus ideas.</p>
        <div className={styles.heroActions}>
          <a className={styles.heroPrimary} href="#herramientas-estudio">Explorar ahora <InterfaceIcon name="right"/></a>
          <a className={styles.heroSecondary} href="#recorrido">Ver el estudio <InterfaceIcon name="external"/></a>
        </div>
      </div>
      <Link href="/astro/carta-natal" className={styles.leftPanel} prefetch={false}><InterfaceIcon name="orbit"/><span>Carta astral</span></Link>
      <Link href="/gifts/navidad" className={styles.rightPanel} prefetch={false}><InterfaceIcon name="gift"/><span>Regalos de Navidad</span></Link>
      <a href="#herramientas-estudio" className={styles.scroll}>Desliza para explorar <span aria-hidden="true">↓</span></a>
    </section>
    <section className={styles.tools} id="herramientas-estudio" aria-labelledby="studio-tools">
      <header><h2 id="studio-tools">Elige por dónde empezar.</h2><p>Abre una herramienta o recorre las mesas del estudio.</p></header>
      <div className="cf:grid cf:grid-cols-2 cf:gap-3 cf:md:grid-cols-4">
        {services.map(item=><Link href={item.href} key={item.href} className={styles.service} prefetch={false}>
          <InterfaceIcon name={item.icon}/><strong>{item.name}</strong><small>{item.detail}</small>
        </Link>)}
      </div>
    </section>
    <StudioStories/>
    <section className={styles.team} id="equipo" aria-labelledby="studio-team">
      <div><h2 id="studio-team">Los seis dragones del estudio</h2><p>Cada dragón presenta una parte del estudio.</p></div>
      <StudioSceneView scene="team" pose="wave"/>
      <div className={styles.teamNames}>{robots.map(robot=><div key={robot.name}><i style={{background:robot.color}}/><strong>{robot.name}</strong><small>{robot.role}</small></div>)}</div>
    </section>
    <FlameCustomizer/>
    <StudioRooms/>
  </div>;
}

export function StudioCallToAction(){
  return <section className={styles.close} aria-labelledby="studio-close">
    <StudioSceneView scene="cta" pose="wave"/>
    <div className={styles.closeCard}>
      <h2 id="studio-close">Abre tu próxima idea.</h2>
      <Link className={styles.action} href="/tools">Empezar con las herramientas</Link>
      {profilesEnabled && <Link className={styles.inline} href="/registro">Crear mi perfil <InterfaceIcon name="external"/></Link>}
    </div>
  </section>;
}
