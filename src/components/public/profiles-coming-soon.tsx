import Link from 'next/link';
import { SiteText } from '@/components/site-language';
import { profilePauseTitle, profilePauseDescription, profilePauseAction } from '@/lib/features/risk-control-copy';

export function ProfilesComingSoon() {
  return <main className="legalPage publicShowcase" data-profiles-coming-soon>
    <h1><SiteText copy={profilePauseTitle}/></h1>
    <p><SiteText copy={profilePauseDescription}/></p>
    <Link className="ctaButton" href="/shop"><SiteText copy={profilePauseAction}/></Link>
  </main>;
}
