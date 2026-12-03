import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Online Birthday Surprise Box | CitaFuego Gifts',
    description: 'Create a birthday surprise box: friends leave secret messages and the birthday person opens them whenever you decide. Free, no sign-up.',
    path: '/en/gifts/birthday-surprise',
  }),
  alternates: {
    languages: {
      es: '/gifts/birthday-surprise',
      pt: '/pt/gifts/birthday-surprise',
      'x-default': '/gifts/birthday-surprise',
    },
  },
};

const faq=[
  ['When do messages open?','You choose: all together on the birthday, or one per day in a countdown.'],
  ['Is it free?','Yes, completely free and no sign-up for everyone.'],
  ['Can messages be anonymous?','Yes: each person can mark &quot;anonymous message&quot; when writing.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Digital gifts','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Birthday Surprise Box','item':absoluteUrl('/en/gifts/birthday-surprise')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function BirthdayEnPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎂 CitaFuego Gifts · Birthday</p>
    <h1>Birthday Surprise Box</h1>
    <p className="giftLead">A collective digital gift: everyone who cares leaves a secret message and the box opens on the big day, no matter which country they are in.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=birthday_surprise_box">Create surprise box free</Link><Link className="ghostButton" href="/gifts">All gifts</Link></div>
    <h2>How it works</h2>
    <ol><li>Pick the person&apos;s name and the opening date.</li><li>Share the link with friends and family.</li><li>Each person leaves a message (up to 3 per person).</li><li>The box opens when you decide: all messages at once.</li></ol>
    <h2>Privacy</h2>
    <p>Messages stay sealed until opening; nobody can read them early, not even you.</p>
    <h2>FAQ</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/en/gifts/christmas-advent-calendar">Advent Calendar</Link> · <Link href="/en/gifts/new-year-wishes">New Year Wish Wall</Link></p>
  </main>;
}
