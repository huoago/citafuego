import type { Metadata } from 'next';
import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { TerritoryStudio } from './territory-studio';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import styles from './territory.module.css';

export const metadata: Metadata = publicMetadata({
  title:'Conquista de territorios con GPS | CitaFuego Fitness',
  description:'Camina, corre o pedalea en un circuito cerrado. Conquista territorios, personalízalos y reta a otros jugadores en el mapa.',
  path:'/fitness/territorio',
});

export default function TerritoryPage() {
  return <main className={styles.shell}>
    <header className={styles.hero}>
      <div><Link href="/fitness">← CitaFuego Fitness</Link>
        <h1>Conquista<br/>tu territorio.</h1>
        <p>Camina, corre o pedalea. Cierra el circuito y deja tu marca en el mapa.</p>
      </div>
      <a href="#reglas">Reglas de conquista ↓</a>
    </header>
    <TerritoryStudio/>
    <section className={styles.rules} id="reglas" aria-labelledby="reglas-title">
      <h2 id="reglas-title">Cómo conquistar</h2>
      <ol>
        <li><strong>Cierra el circuito.</strong> Recorre 350 m o más con señal continua y termina a no más de 65 m del inicio. Tu ruta debe encerrar al menos 1 500 m².</li>
        <li><strong>Publica tu territorio.</strong> Personaliza su nombre y color. Desde la publicación, tendrás siete días de protección.</li>
        <li><strong>Reta después de siete días.</strong> Selecciona el territorio en el mapa. Tu circuito debe cubrir al menos el 80 % de su superficie, sin superar 1,5 veces el tamaño original. Para tomarlo, supera la velocidad media en movimiento del dueño por cualquier modo deportivo.</li>
      </ol>
      <p>La modalidad se estima por la velocidad habitual del recorrido: menos de 7 km/h caminata, de 7 a menos de 16 carrera y 16 km/h o más ciclismo. Hay ritmos que se solapan. Mantén la pestaña en primer plano y consulta el mapa al detenerte.</p>
      <p>Solo se publica un contorno simplificado, el nombre del territorio y sus marcas deportivas. El navegador envía la ruta al pulsar Publicar para validarla; no se archiva ni aparece en el mapa. OpenFreeMap sirve el mapa base con datos de OpenStreetMap. Elige rutas públicas que puedas recorrer legalmente.</p>
    </section>
  </main>;
}
