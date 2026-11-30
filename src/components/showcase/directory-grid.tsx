import { DirectoryGridClient } from '@/components/showcase/directory-grid-client';
import type { ShowcaseCard } from '@/lib/showcase/server';

export function DirectoryGrid({ profiles, emptyCta, emptyTitle, emptyText }: { profiles: ShowcaseCard[]; emptyCta?: string; emptyTitle?: string; emptyText?: string }) {
  return <DirectoryGridClient profiles={profiles} emptyCta={emptyCta} emptyTitle={emptyTitle} emptyText={emptyText} />;
}
