import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { PointsPanel } from './points-panel';
import styles from './points.module.css';

export const metadata=publicMetadata({
  title:'Puntos de territorio | CitaFuego Fitness',
  description:'Gana puntos con conquistas válidas, consulta la emisión por rondas y desbloquea colores para tus territorios.',
  path:'/fitness/puntos',
});

export default function PointsPage(){
  return <main className={styles.shell}>
    <header><Link href="/fitness/territorio">← Mapa de territorios</Link>
      <h1>Puntos de<br/>territorio.</h1>
      <p>Conquista en el mapa y desbloquea combinaciones de color para tus territorios.</p>
    </header>
    <PointsPanel/>
    <section className={styles.rules} aria-labelledby="points-rules">
      <h2 id="points-rules">Reglas de emisión</h2>
      <p>La primera recompensa es de 64 puntos. Después de cada 1 024 conquistas recompensadas en todo CitaFuego, la recompensa se reduce a la mitad. El ciclo termina tras once rondas.</p>
      <p>Se premian hasta tres conquistas por cuenta y día UTC. Las conquistas a menos de 150 m del centro de una conquista premiada de la misma cuenta esperan siete días antes de volver a sumar puntos. Las conquistas anteriores al lanzamiento no se abonan.</p>
      <h2>Uso en CitaFuego</h2>
      <p>Los puntos son recompensas de uso interno. El registro público permite verificar la emisión, pero en esta fase CitaFuego valida las conquistas y gestiona el saldo. Una futura red pública requerirá otro lanzamiento con validadores independientes.</p>
    </section>
  </main>;
}
