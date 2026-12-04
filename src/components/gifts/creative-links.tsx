'use client';

import { InterfaceTile } from '@/components/interface/tile';
import { useSiteLanguage } from '@/components/site-language';
import { creativeToolCopy } from '@/lib/home-feature-copy';

export function CreativeLinks() {
  const locale = useSiteLanguage();
  const [title, canvas, album, music, video] = creativeToolCopy[locale];
  return <section aria-label={title} lang={locale === 'zh' ? 'zh-Hans' : locale}>
    <h2>{title}</h2>
    <div className="interfaceTiles">
      <InterfaceTile href="/gifts/canvas" name={canvas} icon="canvas" />
      <InterfaceTile href="/gifts/album" name={album} icon="album" />
      <InterfaceTile href="/gifts/ai-music" name={music} icon="music" />
      <InterfaceTile href="/gifts/ai-video" name={video} icon="video" />
    </div>
  </section>;
}
