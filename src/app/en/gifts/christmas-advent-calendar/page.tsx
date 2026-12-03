import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Advent Calendar with Friends — free | CitaFuego Gifts',
    description: 'Create your Christmas calendar for free: invite friends to leave secret messages in 24 doors and open a new surprise every day until Christmas. No sign-up.',
    path: '/en/gifts/christmas-advent-calendar',
  }),
  alternates: {
    languages: {
      es: '/gifts/christmas-advent-calendar',
      pt: '/pt/gifts/christmas-advent-calendar',
      'x-default': '/gifts/christmas-advent-calendar',
    },
  },
};

const faq=[
  ['Is it free?','Yes. Creating the calendar, sharing the link, leaving messages and opening one door per day is 100% free, with no sign-up.'],
  ['Do my friends need an account?','No. Each person just opens the link, picks a free door and writes a message (max 200 characters, up to 3 doors per person).'],
  ['Can I read messages early?','No. Content stays sealed on the server and is only delivered on each door&apos;s date. Not even you can open them early.'],
  ['How many doors?','Choose 7, 12 or 24 days, or set custom dates and a timezone.'],
  ['Can messages be anonymous?','Yes: writers can mark &quot;anonymous message&quot;.'],
];
const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Digital gifts','item':absoluteUrl('/gifts')},{'@type':'ListItem','position':3,'name':'Advent Calendar with Friends','item':absoluteUrl('/en/gifts/christmas-advent-calendar')}]};
const faqJson={'@context':'https://schema.org','@type':'FAQPage','mainEntity':faq.map(([q,a])=>({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}}))};

export default function AdventLandingEnPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(faqJson)}} />
    <p className="eyebrow">🎄 CitaFuego Gifts · Christmas</p>
    <h1>Advent Calendar with Friends</h1>
    <p className="giftLead">Create your Christmas calendar for free, invite your friends to leave secret messages and discover a new surprise every day. No sign-up, no app, works on any phone.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear?tpl=advent_christmas_24">Create my calendar free</Link><Link className="ghostButton" href="/gifts">All gifts</Link></div>
    <h2>How it works</h2>
    <ol>
      <li>Pick your name and the number of doors (7, 12 or 24).</li>
      <li>Share the link on WhatsApp, Instagram, TikTok or email.</li>
      <li>Friends pick free doors and leave secret messages (text, emojis and stickers).</li>
      <li>From December 1 (or the date you choose) one door opens per day at midnight in your timezone.</li>
    </ol>
    <h2>Who it is for</h2>
    <p>Long-distance couples, families in different countries, friend groups, coworkers and communities: anyone who wants to accompany each other through Christmas with personal messages instead of generic cards.</p>
    <h2>Privacy and safety</h2>
    <p>Doors with a message show only &quot;gift received&quot; and their opening date until the moment arrives. Content is never sent to the browser before the unlock date; verification happens on the server. Private gift pages are marked noindex for search engines.</p>
    <h2>FAQ</h2>
    {faq.map(([q,a])=><div key={q}><p><strong>{q}</strong></p><p>{a}</p></div>)}
    <p><Link href="/en/gifts/new-year-wishes">New Year Wish Wall</Link> · <Link href="/en/gifts/birthday-surprise">Birthday Surprise Box</Link> · <Link href="/en/events">Events calendar</Link></p>
  </main>;
}
