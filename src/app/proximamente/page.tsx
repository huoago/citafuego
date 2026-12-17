import { profilePauseTitle } from '@/lib/features/risk-control-copy';
import { ProfilesComingSoon } from '@/components/public/profiles-coming-soon';
import { privateMetadata, publicMetadata } from '@/lib/seo';

export const metadata = {
  ...publicMetadata({ title: profilePauseTitle.es, description: 'Esta sección de CitaFuego está en preparación.', path: '/proximamente' }),
  ...privateMetadata,
};

export default ProfilesComingSoon;
