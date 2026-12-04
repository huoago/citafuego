import { InterfaceTile } from '@/components/interface/tile';

export function CreativeLinks() {
  return <section aria-label="Estudio creativo">
    <h2>Estudio creativo</h2>
    <div className="interfaceTiles">
      <InterfaceTile href="/gifts/canvas" name="Estudio Canvas" icon="canvas" />
      <InterfaceTile href="/gifts/album" name="Álbum de recuerdos" icon="album" />
      <InterfaceTile href="/gifts/ai-music" name="Música con Suno" icon="music" />
      <InterfaceTile href="/gifts/ai-video" name="Video con Seedance" icon="video" />
    </div>
  </section>;
}
