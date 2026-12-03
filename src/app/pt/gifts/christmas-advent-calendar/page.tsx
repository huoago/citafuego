import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Calendário do Advento com Amigos grátis | CitaFuego Gifts',
    description: 'Crie seu calendário de Natal grátis: convide amigos para deixar mensagens secretas em 24 portas e abra uma surpresa por dia até o Natal. Sem cadastro.',
    path: '/pt/gifts/christmas-advent-calendar',
  }),
  alternates: {
    languages: {
      es: '/gifts/christmas-advent-calendar',
      en: '/en/gifts/christmas-advent-calendar',
      'x-default': '/gifts/christmas-advent-calendar',
    },
  },
};

const faq=[
  ['É grátis?','Sim. Criar o calendário, compartilhar o link, deixar mensagens e abrir uma porta por dia é 100% grátis e sem cadastro.'],
  ['Meus amigos precisam de conta?','Não. Cada pessoa abre o link, escolhe uma porta livre e escreve sua mensagem (máx. 200 caracteres, até 3 portas por pessoa).'],
  ['Posso ler as mensagens antes?','Não. O conteúdo fica selado no servidor e só é entregue na data de cada porta. Nem você consegue abrir antes.'],
  ['Quantas portas?','Escolha 7, 12 ou 24 dias, ou defina datas e fuso horário personalizados.'],
  ['Dá para escrever anônimo?','Sim: quem escreve pode marcar "mensagem anônima".'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Presentes digitais','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Calendário do Advento com Amigos','item':absoluteUrl('/pt/gifts/christmas-advent-calendar')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function AdventLandingPtPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎄 CitaFuego Gifts · Natal</p>
    <h1>Calendário do Advento com Amigos</h1>
    <p className="giftLead">Crie seu calendário de Natal grátis, convide seus amigos para deixar mensagens secretas e descubra uma nova surpresa todos os dias. Sem cadastro, sem aplicativo, funciona em qualquer celular.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=advent_christmas_24">Criar meu calendário grátis</Link><Link className="ghostButton" href="/gifts">Todos os presentes</Link></div>
    <h2>Como funciona</h2>
    <ol>
      <li>Escolha seu nome e o número de portas (7, 12 ou 24).</li>
      <li>Compartilhe o link no WhatsApp, Instagram, TikTok ou e-mail.</li>
      <li>Seus amigos escolhem portas livres e deixam mensagens secretas (texto, emojis e figurinhas).</li>
      <li>A partir de 1º de dezembro (ou da data que você escolher) uma porta abre por dia à meia-noite no seu fuso.</li>
    </ol>
    <h2>Para quem é</h2>
    <p>Casais à distância, famílias em países diferentes, grupos de amigos, colegas de trabalho e comunidades: qualquer grupo que queira acompanhar o Natal com mensagens pessoais em vez de cartões genéricos.</p>
    <h2>Privacidade e segurança</h2>
    <p>Portas com mensagem mostram apenas &quot;presente recebido&quot; e a data de abertura até chegar o momento. O conteúdo nunca é enviado ao navegador antes da data de desbloqueio; a verificação acontece no servidor. Páginas de presentes privados são marcadas como noindex para os buscadores.</p>
    <h2>Perguntas frequentes</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/pt/gifts/new-year-wishes">Mural de Desejos de Ano Novo</Link> · <Link href="/pt/gifts/birthday-surprise">Caixa Surpresa de Aniversário</Link> · <Link href="/pt/events">Calendário de eventos</Link></p>
  </main>;
}
