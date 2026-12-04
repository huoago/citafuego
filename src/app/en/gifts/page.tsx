import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Digital gifts with friends | CitaFuego Gifts',
    description: 'Create advent calendars, wish walls, surprise boxes and time capsules for free. Invite friends to leave secret messages with no sign-up.',
    path: '/en/gifts',
  }),
  alternates: {
    languages: {
      es: '/gifts',
      pt: '/pt/gifts',
      'zh-Hans': '/zh/gifts',
      'x-default': '/gifts',
    },
  },
};

const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Digital gifts','item':absoluteUrl('/en/gifts')}]};

export default function GiftsEnPage(){
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">CitaFuego Gifts · Free · No sign-up</p>
    <h1>Digital gifts your friends fill with messages</h1>
    <p>Create a gift, share one link and let the people you love leave secret messages. Each one opens on its date: one per day until Christmas, on the birthday, or whenever you decide.</p>
    <div className="marketingActions"><Link className="ctaButton" href="/gifts/crear">Create my gift free</Link><Link className="ghostButton" href="/en/events">Events calendar</Link></div>
    <h2>Featured products</h2>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/en/gifts/christmas-advent-calendar"><span className="giftTemplateEmoji">🎄</span><strong>Advent Calendar with Friends</strong><small>24 secret messages, one per day until Christmas. Start before December 1.</small></Link>
      <Link className="giftTemplateCard" href="/en/gifts/new-year-wishes"><span className="giftTemplateEmoji">🎆</span><strong>New Year Wish Wall</strong><small>Everyone leaves a wish, revealed together on New Year.</small></Link>
      <Link className="giftTemplateCard" href="/en/gifts/birthday-surprise"><span className="giftTemplateEmoji">🎂</span><strong>Birthday Surprise Box</strong><small>Available all year: the box opens on the big day.</small></Link>
    </div>
    <h2>How it works</h2>
    <ol>
      <li><strong>Create</strong> a calendar or surprise box in under a minute (no sign-up).</li>
      <li><strong>Share</strong> the link on WhatsApp, Instagram, TikTok or anywhere.</li>
      <li><strong>Friends leave secret messages</strong> in free doors (max 200 characters, up to 3 per person).</li>
      <li><strong>Unlock</strong> one message per day. Nobody can read them early: not you, not us.</li>
    </ol>
    <h2>FAQ</h2>
    <p><strong>Is it free?</strong> Yes: creating, sharing, writing and unlocking is 100% free with no sign-up. Optional premium extras (extra themes, golden calendar, HD keepsake) will launch later with clear prices.</p>
    <p><strong>Do my friends need an account?</strong> No. They just open the link and write.</p>
    <p><strong>Can messages be read early?</strong> No. Content stays sealed on the server and is delivered only on its unlock date — even for the creator.</p>
    <p><Link href="/en/gifts/christmas-advent-calendar">Advent Calendar with Friends</Link> · <Link href="/en/gifts/new-year-wishes">New Year Wish Wall</Link> · <Link href="/en/gifts/birthday-surprise">Birthday Surprise Box</Link> · <Link href="/privacidad">Privacy</Link></p>
  </main>;
}
