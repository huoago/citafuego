import { MediaConverter } from '@/components/local-tools/media-converter';
import { ToolShell } from '@/components/local-tools/tool-shell';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Convertir MP4 a GIF o MP3 y convertir audio',
  description: 'Convierte clips a GIF, extrae audio de videos o cambia entre MP3, WAV y OGG. Gratis, sin cuenta y en tu dispositivo.',
  path: '/tools/multimedia',
});

export default function Page() {
  return <ToolShell current="multimedia">
    <MediaConverter/>
    <details>
      <summary>Códecs, código fuente y licencias</summary>
      <ul>
        <li><a href="https://github.com/Vanilagy/mediabunny/tree/v1.66.6">Mediabunny y su extensión MP3 (MPL 2.0)</a></li>
        <li><a href="https://lame.sourceforge.io/">Código fuente del codificador LAME MP3</a> y <a href="/media-runtime/lame-license.txt">licencia LGPL</a></li>
        <li><a href="https://github.com/mattdesl/gifenc">gifenc (MIT)</a></li>
      </ul>
    </details>
  </ToolShell>;
}
