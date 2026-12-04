import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Special dates for gifting | CitaFuego Gifts',
    description: 'A calendar of special dates for digital gifts: Christmas, New Year, birthdays, Valentine\'s Day and more. Plan your gift campaign ahead of time.',
    path: '/en/events',
  }),
  alternates: {
    languages: {
      es: '/events',
      pt: '/pt/events',
      'x-default': '/events',
    },
  },
};

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Events','item':absoluteUrl('/en/events')}]};

export default function EventsEnPage(){
  return <main className="legalPage publicShowcase">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">CitaFuego Gifts · Events</p>
    <h1>Special dates for gifting</h1>
    <p>Digital gifts work best when prepared ahead: your friends need time to leave their secret messages. Use this calendar to plan the next surprise.</p>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=advent_christmas_24"><span className="giftTemplateEmoji">🎄</span><strong>Christmas · Advent Calendar</strong><small>24 days of secret messages until December 25. Recommended: create before December 1.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=new_year_wish_wall"><span className="giftTemplateEmoji">🎆</span><strong>New Year · Wish Wall</strong><small>Everyone leaves a wish, revealed together when the year starts.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=birthday_surprise_box"><span className="giftTemplateEmoji">🎂</span><strong>Birthday · Surprise Box</strong><small>Available all year: the box opens on the big day.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=valentine_box"><span className="giftTemplateEmoji">💌</span><strong>Valentine&apos;s Day · February 14</strong><small>Love and friendship messages for the day of lovers.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=time_capsule_2027"><span className="giftTemplateEmoji">🌌</span><strong>Time Capsule</strong><small>Seal messages today and open them on a future date.</small></Link>
    </div>
    <h2>Recommended planning</h2>
    <p>Invite 60 days ahead for big events (Christmas, New Year, Valentine&apos;s Day), 30 days for birthdays, and 7–14 days for spontaneous surprise boxes. Messages can be left any time before the opening date.</p>
    <p><Link href="/en/gifts">Gift center</Link> · <Link href="/gifts/crear">Create a surprise</Link></p>
  </main>;
}
