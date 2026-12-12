import Link from 'next/link';
import type { ReactNode } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import styles from './tools.module.css';

export const toolCategories = [
  { slug: 'imagenes', name: 'Imágenes', icon: 'canvas', summary: 'JPG, PNG, WebP, SVG e ICO', description: 'Convierte, comprime, cambia el tamaño y quita fondos de color uniforme.' },
  { slug: 'pdf', name: 'PDF', icon: 'file', summary: 'PDF, Word, JPG y PNG', description: 'Convierte páginas, crea documentos desde imágenes, une, divide y comprime PDF.' },
  { slug: 'texto', name: 'Texto y datos', icon: 'write', summary: 'JSON, YAML, XML, CSV y más', description: 'Convierte datos, pasa Markdown a HTML o PDF y codifica texto en Base64.' },
  { slug: 'tiktok', name: 'TikTok', icon: 'video', summary: 'MP4, audio y fotos', description: 'Descarga archivos disponibles desde el enlace de una publicación pública.' },
  { slug: 'multimedia', name: 'Audio y video', icon: 'video', summary: 'MP4, GIF, MP3, OGG y WAV', description: 'Recorta un video para crear un GIF, extrae su audio o cambia de formato.' },
] as const;

export function ToolShell({ current, children }: { current?: typeof toolCategories[number]['slug']; children: ReactNode }) {
  const category = toolCategories.find(tool => tool.slug === current);
  return <main className={styles.page} data-local-tools lang="es">
    <div className={styles.shell}>
      <header className={styles.hero} data-detail={!!category}>
        <div>
          <h1>{category ? (category.slug === 'tiktok' ? 'Descargar de TikTok' : category.slug === 'texto' ? 'Conversor de texto y datos' : `Herramientas de ${category.name}`) : 'Herramientas gratis'}</h1>
          <p>{category?.description ?? 'Convierte imágenes, PDF, texto, audio y video en tu navegador. Gratis y sin cuenta.'}</p>
        </div>
        <p className={styles.privacy}><InterfaceIcon name="shield"/><span><strong>{current==='tiktok'?'Archivos de una publicación pública':'Tus archivos no se suben'}</strong><small>{current==='tiktok'?'El enlace se consulta con TikWM.':'La conversión se realiza en tu dispositivo.'}</small></span></p>
      </header>
      <nav className={styles.categories} aria-label="Herramientas gratis">
        <Link href="/tools" aria-current={current ? undefined : 'page'}>Todas</Link>
        {toolCategories.map(tool => <Link key={tool.slug} href={`/tools/${tool.slug}`} aria-current={current === tool.slug ? 'page' : undefined}>
          <InterfaceIcon name={tool.icon}/>{tool.name}
        </Link>)}
      </nav>
      {children}
    </div>
  </main>;
}

export function ToolCards() {
  return <div className={styles.cards}>
    {toolCategories.map(tool => <Link key={tool.slug} href={`/tools/${tool.slug}`} className={styles.card}>
      <span className={styles.cardIcon}><InterfaceIcon name={tool.icon}/></span>
      <span className={styles.cardSummary}>{tool.summary}</span>
      <h2>{tool.name}</h2>
      <p>{tool.description}</p>
      <span className={styles.cardAction}><InterfaceIcon name="right"/></span>
    </Link>)}
  </div>;
}
