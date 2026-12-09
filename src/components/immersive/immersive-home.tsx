import Link from 'next/link';
import { InterfaceIcon, type InterfaceIconName } from '@/components/interface/icon';
import { SiteText } from '@/components/site-language';
import { astroLinks, homePrioritiesCopy } from '@/lib/home-priorities-copy';
import { SceneView } from './scene-view';
import styles from './immersive.module.css';

const destinations=[
  {href:'/shop',icon:'bag',label:homePrioritiesCopy.products},
  {href:'/astro',icon:'orbit',label:homePrioritiesCopy.astrology},
  {href:'/tools',icon:'grid',label:homePrioritiesCopy.tools},
] as const;
const quickLinks: {href:string;title:string;icon:InterfaceIconName}[]=[
  {href:'#astro-destacados',title:'Astrología',icon:'orbit'},
  {href:'#tradiciones',title:'Tradiciones',icon:'hexagram'},
  {href:'#productos',title:'Productos digitales',icon:'bag'},
  {href:'#herramientas',title:'Herramientas gratis',icon:'grid'},
  {href:'#estudio',title:'Estudio creativo',icon:'canvas'},
];

function FeatureLinks({ links }: {links:{href:string;label:string;icon:InterfaceIconName}[]}) {
  return <div className={styles.featureLinks}>
    {links.map(link=><Link href={link.href} key={link.href} prefetch={false}><InterfaceIcon name={link.icon}/><span>{link.label}</span><InterfaceIcon name="right"/></Link>)}
  </div>;
}

export function ImmersiveHome() {
  return <div className={styles.universe}>
    <section className={styles.hero} aria-labelledby="home-priorities">
      <div className={styles.heroCopy}>
        <div className={styles.heroMark}><InterfaceIcon name="sun"/> CitaFuego</div>
        <h2 id="home-priorities"><SiteText copy={homePrioritiesCopy.titleStart}/>{' '}<em><SiteText copy={homePrioritiesCopy.titleEnd}/></em></h2>
        <p>Consulta tu carta astral, crea una agenda y usa herramientas gratuitas para el día a día.</p>
        <div className={styles.heroActions}>
          <Link href="#astro-destacados" className={styles.primary}>Explorar el zodiaco <InterfaceIcon name="right"/></Link>
          <Link href="/shop" className={styles.secondary}>Ver productos</Link>
        </div>
      </div>
      <div className={styles.heroVisual}>
        <SceneView kind="wheel"/>
        <div className={styles.heroFloat} data-home-destinations>
          {destinations.map(link=><Link key={link.href} href={link.href} prefetch={false}><InterfaceIcon name={link.icon}/><SiteText copy={link.label}/><InterfaceIcon name="external"/></Link>)}
        </div>
      </div>
    </section>
    <nav className={styles.departments} aria-label="Explorar CitaFuego">
      {quickLinks.map(link=><a href={link.href} key={link.href}><InterfaceIcon name={link.icon}/>{link.title}</a>)}
    </nav>

    <div id="astro-destacados" className={styles.astroPair}>
    <section id="astro-interactivo" className={styles.module} data-tone="astral" aria-labelledby="home-astro">
      <div className={styles.moduleCopy}>
        <h2 id="home-astro">Astrología</h2>
        <p>Gira la rueda y explora los doce signos. Abre tu carta natal o consulta tu horóscopo diario.</p>
        <Link className={styles.textLink} href="/astro">Explorar astrología <InterfaceIcon name="right"/></Link>
        <div className={styles.featureLinks}>
          {astroLinks.filter(link=>['/astro/horoscopo-hoy','/astro/horoscopo-2027','/astro/carta-natal'].includes(link.href)).map(link=>
            <Link key={link.href} href={link.href} prefetch={false}><InterfaceIcon name={link.icon}/><span><SiteText copy={link.name}/></span><InterfaceIcon name="right"/></Link>)}
        </div>
      </div>
      <div className={styles.moduleVisual}><SceneView kind="zodiac"/></div>
    </section>

    <section id="tradiciones" className={styles.module} data-tone="crystal" aria-labelledby="home-traditions">
      <div className={styles.moduleCopy}>
        <h2 id="home-traditions">Tradiciones orientales</h2>
        <p>Consulta el I Ching o explora las guías de quiromancia y fisonomía china. Cada herramienta explica su método y sus fuentes.</p>
        <FeatureLinks links={[
          {href:'/astro/iching',label:'I Ching',icon:'hexagram'},
          {href:'/astro/quiromancia-china',label:'Quiromancia china',icon:'palm'},
          {href:'/astro/fisonomia-china',label:'Fisonomía china',icon:'portrait'},
          {href:'/astro/liu-yao',label:'Liu Yao',icon:'coins'},
          {href:'/astro/mei-hua',label:'Mei Hua',icon:'blossom'},
        ]}/>
      </div>
      <div className={styles.moduleVisual}><SceneView kind="crystal"/></div>
    </section>

    </div>
    <section id="productos" className={styles.module} data-tone="paper" aria-labelledby="home-digital">
      <div className={styles.moduleCopy} data-home-products>
        <h2 id="home-digital">Productos digitales</h2>
        <p>Abre la agenda y hojea sus páginas. Personaliza calendarios, álbumes e informes y descárgalos gratis.</p>
        <FeatureLinks links={[
          {href:'/shop/agenda-digital',label:'Agenda digital',icon:'book'},
          {href:'/shop/calendario-personalizado',label:'Calendario personalizado',icon:'calendar'},
          {href:'/shop#astro',label:'Informes en PDF',icon:'file'},
        ]}/>
      </div>
      <div className={styles.moduleVisual}><SceneView kind="book"/></div>
    </section>

    <section id="herramientas" className={styles.module} data-tone="sage" aria-labelledby="home-tools">
      <div className={styles.moduleCopy}>
        <h2 id="home-tools">Herramientas gratis</h2>
        <p>Convierte imágenes, PDF y texto en tu navegador. Los archivos se procesan en tu dispositivo.</p>
        <FeatureLinks links={[
          {href:'/tools/imagenes',label:'Convertir imágenes',icon:'canvas'},
          {href:'/tools/pdf',label:'Trabajar con PDF',icon:'file'},
          {href:'/ai',label:'Directorio de IA gratis',icon:'star'},
          {href:'/github-projects',label:'Proyectos de GitHub',icon:'grid'},
        ]}/>
      </div>
      <div className={styles.moduleVisual}><SceneView kind="converter"/></div>
    </section>

    <section id="estudio" className={styles.module} data-tone="rose" aria-labelledby="home-studio">
      <div className={styles.moduleCopy}>
        <h2 id="home-studio">Estudio creativo</h2>
        <p>Diseña una tarjeta, un póster o un álbum para compartir. Elige el formato y abre su editor.</p>
        <FeatureLinks links={[
          {href:'/gifts/canvas',label:'Estudio Canvas',icon:'canvas'},
          {href:'/gifts/album',label:'Álbum de recuerdos',icon:'book'},
          {href:'/gifts',label:'Regalos digitales',icon:'gift'},
        ]}/>
      </div>
      <div className={styles.moduleVisual}><SceneView kind="studio"/></div>
    </section>
  </div>;
}
