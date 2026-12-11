import Link from 'next/link';
import { publicMetadata } from '@/lib/seo';
import { PointsPanel } from './points-panel';
import styles from './points.module.css';

export const metadata=publicMetadata({
  title:'Puntos de territorio | CitaFuego Fitness',
  description:'Gana puntos al activar tu cuenta, invitar amigos o conquistar territorios. Consulta las reducciones de emisión y desbloquea colores.',
  path:'/fitness/puntos',
});

export default function PointsPage(){
  return <main className={styles.shell}>
    <header><Link href="/fitness/territorio">← Mapa de territorios</Link>
      <h1>Puntos de<br/>territorio.</h1>
      <p>Completa tu registro, invita amigos o conquista en el mapa para desbloquear colores.</p>
    </header>
    <PointsPanel/>
    <section className={styles.rules} aria-labelledby="points-rules">
      <h2 id="points-rules">Reglas de emisión</h2>
      <p>Las recompensas por registro verificado, invitación aprobada y conquista comienzan en 2, 4 y 64 puntos. Cada cuatro años se reducen a la mitad. El mínimo de emisión es 1/1 024 de punto.</p>
      <p>Se premian hasta tres conquistas por cuenta y día UTC. Las conquistas a menos de 150 m del centro de una conquista premiada de la misma cuenta esperan siete días antes de volver a sumar puntos. El premio de registro se aplica a cuentas nuevas con contacto verificado y perfil activo. Las invitaciones se premian cuando superan la revisión de uso real y antifraude.</p>
      <h2>Retiro programado</h2>
      <p>Al inicio de cada una de las primeras cuatro reducciones se retiran 50 millones de puntos aún sin emitir. Los saldos existentes conservan su valor en puntos.</p>
      <h2>Uso en CitaFuego</h2>
      <p>Los puntos son recompensas de uso interno. El registro público permite verificar la emisión, pero en esta fase CitaFuego valida las conquistas y gestiona el saldo. Una futura red pública requerirá otro lanzamiento con validadores independientes.</p>
    </section>
  </main>;
}
