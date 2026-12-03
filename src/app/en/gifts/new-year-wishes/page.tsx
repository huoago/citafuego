import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'New Year Wish Wall — free | CitaFuego Gifts',
    description: 'Gather wishes from friends and family in one place and reveal them together when the new year starts. Free, no sign-up.',
    path: '/en/gifts/new-year-wishes',
  }),
  alternates: {
    languages: {
      es: '/gifts/new-year-wishes',
      pt: '/pt/gifts/new-year-wishes',
      'x-default': '/gifts/new-year-wishes',
    },
  },
};

const faq=[
  ['How does it work?','Create the wall, share the link and everyone leaves a wish (max 200 characters). Wishes are revealed on the date you choose: count down and open them all on New Year.'],
  ['Is it free?','Yes. Creating, sharing, writing and unlocking is 100% free.'],
  ['Do guests need an account?','No: they just open the link and write.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Digital gifts','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'New Year Wish Wall','item':absoluteUrl('/en/gifts/new-year-wishes')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function NewYearEnPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎆 CitaFuego Gifts · New Year</p>
    <h1>New Year Wish Wall</h1>
    <p className="giftLead">Gather the wishes of your friends and family in one place and reveal them together when the year begins. A digital tradition for teams, families and friend groups.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=new_year_wish_wall">Create my wall free</Link><Link className="ghostButton" href="/gifts">All gifts</Link></div>
    <h2>How it works</h2>
    <ol><li>Create the wall in a minute (no sign-up).</li><li>Share the link on WhatsApp or social media.</li><li>Everyone leaves a wish for the new year.</li><li>Wishes are revealed on the date and time you choose.</li></ol>
    <h2>Privacy</h2>
    <p>Wishes stay sealed on the server until the reveal date: nobody, not even the creator, can read them early.</p>
    <h2>FAQ</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/en/gifts/christmas-advent-calendar">Advent Calendar with Friends</Link> · <Link href="/en/gifts/birthday-surprise">Birthday Surprise Box</Link></p>
  </main>;
}
