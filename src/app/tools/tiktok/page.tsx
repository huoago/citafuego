import { tiktokAuthorizedUse } from '@/lib/features/risk-control-copy';
import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import { ToolShell } from '@/components/local-tools/tool-shell';
import { publicMetadata } from '@/lib/seo';
import { TikTokDownloader } from './tiktok-downloader';
import styles from './tiktok.module.css';

export const metadata=publicMetadata({
  title:'Descargar videos, audio y fotos de TikTok | CitaFuego',
  description:'Pega un enlace público de TikTok y descarga el video MP4, el audio o las fotos disponibles. Gratis y sin crear cuenta.',
  path:'/tools/tiktok',
});

export default function Page(){
  return <ToolShell current="tiktok">
    <p className={styles.guide} data-authorized-use><strong><SiteText copy={tiktokAuthorizedUse}/></strong></p>
    <TikTokDownloader/>
    <section className={styles.guide} aria-labelledby="tiktok-help">
      <h2 id="tiktok-help">Cómo descargar desde TikTok</h2>
      <ol>
        <li>Abre una publicación pública y toca <strong>Compartir → Copiar enlace</strong>.</li>
        <li>Pega el enlace arriba y selecciona <strong>Buscar descargas</strong>.</li>
        <li>Elige un archivo. Las opciones dependen de lo que esté disponible para esa publicación.</li>
      </ol>
      <details><summary>¿Cómo se obtienen los archivos?</summary><p>Enviamos el enlace público a TikWM para localizar los archivos. El texto adicional y los parámetros de seguimiento del enlace se descartan antes de la consulta. La calidad y la versión sin marca dependen de la fuente.</p></details>
      <details><summary>¿Qué hago si el enlace falla?</summary><p>Comprueba que sea una publicación pública de TikTok. Si el archivo caducó, busca la publicación de nuevo. Algunos videos pueden estar restringidos por el autor o la región.</p></details>
      <details><summary>¿Cómo extraigo el sonido de un MP4 propio?</summary><p>El resultado de TikTok incluye la pista de la publicación cuando está disponible. Para extraer la mezcla de audio de un MP4 de tu dispositivo, usa el <Link href="/tools/multimedia">conversor de audio y video</Link>.</p></details>
    </section>
  </ToolShell>;
}
