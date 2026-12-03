import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Caixa Surpresa de Aniversário online | CitaFuego Gifts',
    description: 'Crie uma caixa surpresa de aniversário: amigos deixam mensagens secretas e a pessoa homenageada abre quando você decidir. Grátis, sem cadastro.',
    path: '/pt/gifts/birthday-surprise',
  }),
  alternates: {
    languages: {
      es: '/gifts/birthday-surprise',
      en: '/en/gifts/birthday-surprise',
      'x-default': '/gifts/birthday-surprise',
    },
  },
};

const faq=[
  ['Quando as mensagens abrem?','Você escolhe: todas juntas no dia do aniversário ou uma por dia em contagem regressiva.'],
  ['É grátis?','Sim, totalmente grátis e sem cadastro para todos.'],
  ['Pode ser anônimo?','Sim: cada pessoa pode marcar "mensagem anônima" ao escrever.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Presentes digitais','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Caixa Surpresa de Aniversário','item':absoluteUrl('/pt/gifts/birthday-surprise')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function BirthdayPtPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎂 CitaFuego Gifts · Aniversário</p>
    <h1>Caixa Surpresa de Aniversário</h1>
    <p className="giftLead">Um presente digital coletivo: todos que gostam da pessoa deixam uma mensagem secreta e a caixa abre no grande dia, não importa em que país estejam.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=birthday_surprise_box">Criar caixa surpresa grátis</Link><Link className="ghostButton" href="/gifts">Todos os presentes</Link></div>
    <h2>Como funciona</h2>
    <ol><li>Escolha o nome da pessoa e a data de abertura.</li><li>Compartilhe o link com amigos e familiares.</li><li>Cada pessoa deixa uma mensagem (até 3 por pessoa).</li><li>A caixa abre quando você decidir: todas as mensagens de uma vez.</li></ol>
    <h2>Privacidade</h2>
    <p>As mensagens permanecem seladas até a abertura; ninguém pode ler antes, nem você.</p>
    <h2>Perguntas frequentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/pt/gifts/christmas-advent-calendar">Calendário do Advento</Link> · <Link href="/pt/gifts/new-year-wishes">Mural de Ano Novo</Link></p>
  </main>;
}
