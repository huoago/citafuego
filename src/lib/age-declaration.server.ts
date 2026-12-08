import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { ageDeclarationCookie, ageDeclarationVersion } from './age-declaration';

export const hasAgeDeclaration = cache(async () =>
  (await cookies()).get(ageDeclarationCookie)?.value === ageDeclarationVersion);
