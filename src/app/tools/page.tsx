import { SceneView } from '@/components/immersive/scene-view';
import type { Metadata } from 'next';
import { InterfaceTile } from '@/components/interface/tile';
import { ToolCards, ToolShell } from '@/components/local-tools/tool-shell';
import styles from '@/components/local-tools/tools.module.css';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Herramientas gratis para convertir imágenes, PDF y texto',
  description: 'Convierte archivos gratis y sin registro. Comprime imágenes, une PDF y convierte JSON, YAML, XML o CSV en tu navegador sin subir tus archivos.',
  path: '/tools',
});

const utilities = [
  ['canvas', 'Restaurar fotos antiguas', 'Motor propio: reparación de marcas finas, retrato fiel y mejora local privada', '/tools/restaurar-fotos'],
  ['star', 'IA gratis', 'Generadores de video, imágenes y asistentes de trabajo', '/ai'],
  ['grid', 'Proyectos de GitHub', 'Rankings abiertos de la semana y del mes', '/github-projects'],
  ['qr', 'Generador de QR', 'Crea un QR estático', '/tools/generador-qr'],
  ['cake', 'Calculadora de edad', 'Calcula tu edad exacta', '/tools/calculadora-de-edad'],
  ['heart', 'Calculadora de aniversario', 'Días juntos y próximo aniversario', '/tools/calculadora-de-aniversario'],
  ['calendar', 'Invitaciones digitales', 'Diseña invitaciones en PNG', '/tools/invitaciones-digitales'],
  ['people', 'Generador de equipos', 'Reparte nombres en grupos al azar', '/tools/generador-de-equipos'],
  ['canvas', 'Pósters', 'Diseña y descarga un cartel', '/tools/poster'],
  ['file', 'Herramientas para tu web', 'Incrusta herramientas gratuitas', '/tools/embed'],
] as const;

export default function ToolsHome() {
  return <ToolShell>
    <ToolCards/>
    <SceneView kind="converter" compact/>
    <section className={styles.more} aria-labelledby="other-tools">
      <h2 id="other-tools">Más herramientas</h2>
      <div className="interfaceTiles">
        {utilities.map(([icon, name, description, href]) => <InterfaceTile key={href} {...{ href, icon, name, description }}/>)}
      </div>
    </section>
  </ToolShell>;
}
