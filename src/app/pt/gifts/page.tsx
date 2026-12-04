import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Presentes digitais com amigos | CitaFuego Gifts',
    description: 'Crie calendários do advento, murais de desejos, caixas surpresa e cápsulas do tempo grátis. Convide amigos para deixar mensagens secretas sem cadastro.',
    path: '/pt/gifts',
  }),
  alternates: {
    languages: {
      es: '/gifts',
      en: '/en/gifts',
      'zh-Hans': '/zh/gifts',
      'x-default': '/gifts',
    },
  },
};

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Presentes digitais','item':absoluteUrl('/pt/gifts')}]};

export default function GiftsPtPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">CitaFuego Gifts · Grátis · Sem cadastro</p>
    <h1>Presentes digitais que seus amigos preenchem com mensagens</h1>
    <p>Crie um presente, compartilhe um link e deixe as pessoas que você ama escreverem mensagens secretas. Cada uma abre na sua data: uma por dia até o Natal, no aniversário ou quando você decidir.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear">Criar meu presente grátis</Link><Link className="ghostButton" href="/pt/events">Calendário de eventos</Link></div>
    <h2>Produtos em destaque</h2>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/pt/gifts/christmas-advent-calendar"><span className="giftTemplateEmoji">🎄</span><strong>Calendário do Advento com Amigos</strong><small>24 mensagens secretas, uma por dia até o Natal. Comece antes de 1º de dezembro.</small></Link>
      <Link className="giftTemplateCard" href="/pt/gifts/new-year-wishes"><span className="giftTemplateEmoji">🎆</span><strong>Mural de Desejos de Ano Novo</strong><small>Todos deixam um desejo, revelados juntos no Ano Novo.</small></Link>
      <Link className="giftTemplateCard" href="/pt/gifts/birthday-surprise"><span className="giftTemplateEmoji">🎂</span><strong>Caixa Surpresa de Aniversário</strong><small>Disponível o ano todo: a caixa abre no grande dia.</small></Link>
    </div>
    <h2>Como funciona</h2>
    <ol>
      <li><strong>Crie</strong> um calendário ou caixa surpresa em menos de um minuto (sem cadastro).</li>
      <li><strong>Compartilhe</strong> o link no WhatsApp, Instagram, TikTok ou onde quiser.</li>
      <li><strong>Amigos deixam mensagens secretas</strong> nas portas livres (máx. 200 caracteres, até 3 por pessoa).</li>
      <li><strong>Desbloqueie</strong> uma mensagem por dia. Ninguém pode ler antes: nem você, nem nós.</li>
    </ol>
    <h2>Perguntas frequentes</h2>
    <p><strong>É grátis?</strong> Sim: criar, compartilhar, escrever e desbloquear é 100% grátis e sem cadastro. Extras premium opcionais (temas extras, calendário dourado, álbum HD) serão lançados depois com preços claros.</p>
    <p><strong>Meus amigos precisam de conta?</strong> Não. Eles só abrem o link e escrevem.</p>
    <p><strong>Dá para ler as mensagens antes?</strong> Não. O conteúdo fica selado no servidor e só é entregue na data de desbloqueio — mesmo para o criador.</p>
    <p><Link href="/pt/gifts/christmas-advent-calendar">Calendário do Advento com Amigos</Link> · <Link href="/pt/gifts/new-year-wishes">Mural de Ano Novo</Link> · <Link href="/pt/gifts/birthday-surprise">Caixa Surpresa de Aniversário</Link> · <Link href="/privacidad">Privacidade</Link></p>
  </main>;
}
