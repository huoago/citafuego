import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Datas especiais para presentear | CitaFuego Gifts',
    description: 'Um calendário de datas especiais para presentes digitais: Natal, Ano Novo, aniversários, Dia dos Namorados e mais. Planeje sua campanha de presentes com antecedência.',
    path: '/pt/events',
  }),
  alternates: {
    languages: {
      es: '/events',
      en: '/en/events',
      'x-default': '/events',
    },
  },
};

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Eventos','item':absoluteUrl('/pt/events')}]};

export default function EventsPtPage(){
  return <main className="legalPage publicShowcase">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">CitaFuego Gifts · Eventos</p>
    <h1>Datas especiais para presentear</h1>
    <p>Presentes digitais funcionam melhor quando preparados com antecedência: seus amigos precisam de tempo para deixar mensagens secretas. Use este calendário para planejar a próxima surpresa.</p>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=advent_christmas_24"><span className="giftTemplateEmoji">🎄</span><strong>Natal · Calendário do Advento</strong><small>24 dias de mensagens secretas até 25 de dezembro. Recomendado: criar antes de 1º de dezembro.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=new_year_wish_wall"><span className="giftTemplateEmoji">🎆</span><strong>Ano Novo · Mural de Desejos</strong><small>Todos deixam um desejo, revelados juntos quando o ano começa.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=birthday_surprise_box"><span className="giftTemplateEmoji">🎂</span><strong>Aniversário · Caixa Surpresa</strong><small>Disponível o ano todo: a caixa abre no grande dia.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=valentine_box"><span className="giftTemplateEmoji">💌</span><strong>Dia dos Namorados · 12 de junho (Brasil)</strong><small>Mensagens de amor e amizade.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=time_capsule_2027"><span className="giftTemplateEmoji">🌌</span><strong>Cápsula do Tempo</strong><small>Sele mensagens hoje e abra em uma data futura.</small></Link>
    </div>
    <h2>Planejamento recomendado</h2>
    <p>Convide com 60 dias de antecedência para grandes eventos (Natal, Ano Novo, Dia dos Namorados), 30 dias para aniversários e 7–14 dias para caixas surpresa espontâneas. As mensagens podem ser deixadas a qualquer momento antes da data de abertura.</p>
    <p><Link href="/pt/gifts">Central de presentes</Link> · <Link href="/gifts/crear">Criar surpresa</Link></p>
  </main>;
}
