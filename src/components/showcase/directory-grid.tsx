import { DirectoryGridClient } from '@/components/showcase/directory-grid-client';
import type { ShowcaseCard } from '@/lib/showcase/server';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';
import { AgeDeclarationCard } from './age-declaration-card';

export async function DirectoryGrid({ profiles, emptyCta, emptyTitle, emptyText }: { profiles: ShowcaseCard[]; emptyCta?: string; emptyTitle?: string; emptyText?: string }) {
  if (!(await hasAgeDeclaration())) return <AgeDeclarationCard/>;
  return <DirectoryGridClient profiles={profiles} emptyCta={emptyCta} emptyTitle={emptyTitle} emptyText={emptyText} />;
}
