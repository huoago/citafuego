import { SceneView } from '@/components/immersive/scene-view';
import type { Metadata } from 'next';
import { InteriorIntro } from '@/components/public/interior-intro';
import { SiteText } from '@/components/site-language';
import { getGithubRankings } from '@/lib/directories/github';
import { publicMetadata } from '@/lib/seo';

const labels = {
  overall: { es: 'Ranking general', en: 'Overall ranking', pt: 'Ranking geral', zh: '综合榜' },
  monthly: { es: 'Este mes', en: 'This month', pt: 'Este mês', zh: '月榜' },
  weekly: { es: 'Esta semana', en: 'This week', pt: 'Esta semana', zh: '周榜' },
};
const periods = ['overall', 'monthly', 'weekly'] as const;
const count = Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

export const metadata: Metadata = publicMetadata({
  title: 'Proyectos abiertos populares en GitHub', description: 'Diez proyectos con licencia abierta en cada ranking general, mensual y semanal.',
  path: '/github-projects',
});
export const revalidate = 43200;

export default async function GithubProjectsPage() {
  const rankings = await getGithubRankings();
  return <main className="legalPage directoryPage">
    <InteriorIntro theme="studio" title={{ es: 'Proyectos de GitHub', en: 'GitHub projects', pt: 'Projetos do GitHub', zh: 'GitHub 项目' }}
      description={{ es: 'Descubre proyectos públicos con licencia abierta, con datos de GitHub.', en: 'Discover popular openly licensed projects using GitHub data.', pt: 'Descubra projetos populares com licenças abertas e dados do GitHub.', zh: '用 GitHub 数据发现热门、可免费使用的开放许可项目。' }}/>
    <SceneView kind="github" compact/>
    <nav className="directorySections" aria-label="GitHub rankings">
      {periods.map(period => <a key={period} href={'#' + period}><SiteText copy={labels[period]}/></a>)}
    </nav>
    {periods.map(period => <section key={period} id={period} className="directorySection" data-github-ranking={period}>
      <header>
        <h2><SiteText copy={labels[period]}/></h2>
        <span><SiteText copy={{ es: 'Datos del', en: 'Snapshot', pt: 'Dados de', zh: '数据日期' }}/> <time dateTime={rankings[period].date}>{rankings[period].date.slice(0, 10)}</time></span>
      </header>
      <ol className="githubRankList">
        {rankings[period].projects.map(project => <li key={project.name}>
          <div>
            <h3><a href={'https://github.com/' + project.name} target="_blank" rel="noopener noreferrer">{project.name} ↗</a></h3>
            {project.description && <p>{project.description}</p>}
            <small>{project.license}{project.language && ' · ' + project.language}</small>
          </div>
          <div className="directoryMetrics">
            <strong>{project.score !== undefined ? project.score.toFixed(1) + ' / 100' : '+' + count.format(project.gains ?? 0) + ' ★'}</strong>
            <span>{count.format(project.stars)} ★ · {count.format(project.forks)} forks</span>
          </div>
        </li>)}
      </ol>
    </section>)}
    <p><SiteText copy={{
      es: 'Ranking general de hasta 100 repositorios muy estrellados: 70 % estrellas y 20 % forks relativos al máximo del grupo, 10 % actividad en los últimos 180 días. Los rankings por periodo conservan el orden de GitHub Trending tras filtrar por licencia. Se intenta actualizar cada 12 horas y se muestra la fecha de los datos disponibles.',
      en: 'Overall uses up to 100 highly starred repos: 70% stars and 20% forks relative to the pool leaders, 10% activity over 180 days. Period rankings follow GitHub Trending after license filtering. Refresh is attempted every 12 hours; each list shows the data date.',
      pt: 'O ranking geral usa até 100 repositórios populares: 70% estrelas, 20% forks e 10% atividade em 180 dias. As listas por período mantêm a ordem do GitHub Trending após filtrar as licenças. A página informa a data dos dados.',
      zh: '综合榜从最多 100 个高星项目中计算，星标占 70%，Fork 占 20%，近 180 天的更新活跃度占 10%。周榜和月榜沿用 GitHub Trending 顺序并筛选许可证。每 12 小时尝试刷新，榜单显示数据日期。',
    }}/></p>
    <p><SiteText copy={{ es:'Las licencias de los repositorios son abiertas. Los servicios externos, el alojamiento o el hardware pueden tener costos propios.',
      en:'Repositories have open licenses. External services, hosting and hardware may have their own costs.',
      pt:'Os repositórios têm licenças abertas. Serviços externos, hospedagem e hardware podem ter custos próprios.',
      zh:'榜单项目采用开放许可证。使用外部 API、托管服务或硬件可能产生费用。' }}/></p>
    <p><a href="https://github.com/trending" target="_blank" rel="noopener noreferrer">GitHub Trending ↗</a></p>
  </main>;
}
