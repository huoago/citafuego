import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Mural de Desejos de Ano Novo grátis | CitaFuego Gifts',
    description: 'Reúna os desejos de amigos e familiares em um só lugar e revele todos juntos quando o ano começar. Grátis, sem cadastro.',
    path: '/pt/gifts/new-year-wishes',
  }),
  alternates: {
    languages: {
      es: '/gifts/new-year-wishes',
      en: '/en/gifts/new-year-wishes',
      'x-default': '/gifts/new-year-wishes',
    },
  },
};

const faq=[
  ['Como funciona?','Você cria o mural, compartilha o link e todos deixam um desejo (máx. 200 caracteres). Os desejos são revelados na data que você escolher: faça a contagem regressiva e abra tudo no Ano Novo.'],
  ['É grátis?','Sim. Criar, compartilhar, escrever e desbloquear é 100% grátis.'],
  ['Convidados precisam de conta?','Não: basta abrir o link e escrever.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Presentes digitais','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Mural de Desejos de Ano Novo','item':absoluteUrl('/pt/gifts/new-year-wishes')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function NewYearPtPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎆 CitaFuego Gifts · Ano Novo</p>
    <h1>Mural de Desejos de Ano Novo</h1>
    <p className="giftLead">Reúna os desejos dos seus amigos e familiares em um só lugar e revele todos juntos quando o ano começar. Uma tradição digital para times, famílias e grupos de amigos.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=new_year_wish_wall">Criar meu mural grátis</Link><Link className="ghostButton" href="/gifts">Todos os presentes</Link></div>
    <h2>Como funciona</h2>
    <ol><li>Crie o mural em um minuto (sem cadastro).</li><li>Compartilhe o link no WhatsApp ou nas redes.</li><li>Cada pessoa deixa um desejo para o ano novo.</li><li>Os desejos são revelados na data e hora que você escolher.</li></ol>
    <h2>Privacidade</h2>
    <p>Os desejos permanecem selados no servidor até a data de revelação: ninguém, nem o criador, pode ler antes.</p>
    <h2>Perguntas frequentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/pt/gifts/christmas-advent-calendar">Calendário do Advento com Amigos</Link> · <Link href="/pt/gifts/birthday-surprise">Caixa Surpresa de Aniversário</Link></p>
  </main>;
}
