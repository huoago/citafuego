import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import type { SiteTranslation } from '@/lib/site-language';

type Copy = string | SiteTranslation;
const text = (copy: Copy) => typeof copy === 'string' ? copy : <SiteText copy={copy}/>;

export function InteriorIntro({ title, description, theme = 'astro', back }: {
  title: Copy; description?: Copy; theme?: 'astro' | 'gifts' | 'shop' | 'studio'; back?: { href: string; label: Copy };
}) {
  return <header className="publicGiftIntro interiorIntro" data-theme={theme}>
    {back && <Link className="interiorBack" href={back.href}>‹ {text(back.label)}</Link>}
    <h1>{text(title)}</h1>
    {description && <p>{text(description)}</p>}
  </header>;
}
