export type GithubProject = { name: string; description: string; stars: number; forks: number; license: string; language: string | null; pushed: string | null; score?: number; gains?: number };
export type GithubPeriod = 'weekly' | 'monthly';
export function repository(item: unknown): GithubProject | null;
export function rankOverall(items: unknown[], now: number): GithubProject[];
export function readTrending(html: string, period: GithubPeriod): { name: string; gains: number }[];
