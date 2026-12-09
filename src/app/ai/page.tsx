import { SceneView } from '@/components/immersive/scene-view';
import type { Metadata } from 'next';
import { InteriorIntro } from '@/components/public/interior-intro';
import { SiteText } from '@/components/site-language';
import { aiTraffic, guestAi, popularAi, type AiTool } from '@/lib/directories/ai';
import { publicMetadata } from '@/lib/seo';

const labels = {
  office: { es:'Oficina y estudio', en:'Office and study', pt:'Escritório e estudo', zh:'AI 办公' },
  video: { es:'Generación de video', en:'Video generation', pt:'Geração de vídeo', zh:'AI 生成视频' },
  image: { es:'Generación de imágenes', en:'Image generation', pt:'Geração de imagens', zh:'AI 生成图片' },
  guest: { es:'Acceso de visitante', en:'Guest access', pt:'Acesso de visitante', zh:'游客试用' },
};
const categories = ['office','video','image'] as const;

export const metadata: Metadata = publicMetadata({
  title:'IA gratis para oficina, video e imágenes',
  description:'Directorio de herramientas de IA con planes gratuitos y accesos directos para generar video e imágenes como visitante.',
  path:'/ai',
});

function Tool({ tool }: { tool: AiTool }) {
  return <article className="aiDirectoryCard" data-ai-tool={tool.name}>
    <small>{tool.guest ? <SiteText copy={labels.guest}/> : <SiteText copy={{ es:'Plan gratuito', en:'Free tier', pt:'Plano grátis', zh:'免费方案' }}/>}</small>
    <h3>{tool.name}</h3>
    <p><SiteText copy={{ es:tool.es, en:tool.en, pt:tool.en, zh:tool.zh }}/></p>
    {tool.rank !== undefined && <p className="aiTrafficLabel">
      <SiteText copy={{ es:'Puesto en la fuente', en:'Source rank', pt:'Posição na fonte', zh:'来源榜单排名' }}/> #{tool.rank}
      {tool.visits && <> · {tool.visits} <SiteText copy={{ es:'visitas/mes', en:'visits/month', pt:'visitas/mês', zh:'月访问量' }}/></>}
    </p>}
    <div className="aiDirectoryActions">
      <a className="ctaButton" href={tool.url} rel="noopener noreferrer" target="_blank">
        <SiteText copy={tool.guest ? { es:'Abrir el generador', en:'Open generator', pt:'Abrir gerador', zh:'直达生成器' }
          : { es:'Abrir herramienta', en:'Open tool', pt:'Abrir ferramenta', zh:'打开工具' }}/> ↗
      </a>
      {(!tool.guest || tool.url !== tool.terms) && <a href={tool.terms} rel="noopener noreferrer" target="_blank">
        <SiteText copy={{ es:'Cupos y requisitos', en:'Limits and access', pt:'Limites e acesso', zh:'额度与登录要求' }}/>
      </a>}
    </div>
  </article>;
}

export default function FreeAiPage() {
  return <main className="legalPage directoryPage">
    <InteriorIntro theme="studio" title={{ es:'IA gratis', en:'Free AI tools', pt:'Ferramentas de IA grátis', zh:'免费 AI 导航' }}
      description={{ es:'Asistentes para el trabajo y generadores de video e imágenes. Abre cada herramienta en su sitio oficial.',
        en:'Find productivity assistants and video and image generators. Open each tool on its official site.',
        pt:'Assistentes de trabalho e geradores de vídeo e imagem, com acesso ao site oficial.',
        zh:'从常用办公助手到视频和图片生成器，直接进入工具官方页面。' }}/>
    <SceneView kind="ai" compact/>
    <nav className="directorySections" aria-label="AI categories">
      <a href="#guest"><SiteText copy={labels.guest}/></a>
      {categories.map(category => <a key={category} href={'#' + category}><SiteText copy={labels[category]}/></a>)}
    </nav>
    <section className="directorySection" id="guest">
      <header><h2><SiteText copy={labels.guest}/></h2></header>
      <p><SiteText copy={{ es:'Estos proveedores anuncian una modalidad para visitantes. La disponibilidad de generación depende de la región, la cola y los controles del proveedor.',
        en:'These providers advertise guest access. Generation depends on regional availability, queue capacity and the provider’s checks.',
        pt:'Os provedores anunciam acesso para visitantes. A geração depende da região, da fila e dos controles do fornecedor.',
        zh:'下列供应商公开提供游客模式。生成是否可用取决于地区、队列和平台验证。' }}/></p>
      {(['video','image'] as const).map(category => <section key={category}>
        <h3><SiteText copy={labels[category]}/></h3>
        <div className="aiDirectoryGrid">{guestAi[category].map(tool => <Tool key={tool.name} tool={tool}/>)}</div>
      </section>)}
    </section>
    {categories.map(category => <section key={category} id={category} className="directorySection">
      <header><h2><SiteText copy={labels[category]}/></h2>
        <a href={aiTraffic[category]} target="_blank" rel="noopener noreferrer">{category === 'office' ? 'Similarweb' : 'OneLittleWeb'} · 2026-10 ↗</a>
      </header>
      <div className="aiDirectoryGrid">{popularAi[category].map(tool => <Tool key={tool.name} tool={tool}/>)}</div>
    </section>)}
    <p><SiteText copy={{ es:'Los datos estiman visitas web globales. Las opciones populares pueden exigir una cuenta gratuita; revisa los cupos de cada proveedor.',
      en:'Traffic figures estimate global website visits. Popular tools may require a free account; review each provider’s limits.',
      pt:'Os dados estimam visitas globais. Algumas opções exigem uma conta gratuita; confira os limites do provedor.',
      zh:'访问量为全球网页访问估算。热门免费方案可能要求注册，实际生成额度以各供应商为准。' }}/></p>
  </main>;
}
