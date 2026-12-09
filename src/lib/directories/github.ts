import 'server-only';
import { unstable_cache } from 'next/cache';
import { rankOverall, readTrending, repository, type GithubPeriod, type GithubProject } from './github-ranking-core.mjs';
import snapshot from './github-snapshot.json';

const refreshInterval = 43_200;
const search = 'https://api.github.com/search/repositories?' + new URLSearchParams({
  q: 'stars:>50000 archived:false is:public fork:false', sort: 'stars', order: 'desc', per_page: '100',
});
const headers = { 'User-Agent': 'CitaFuego-Open-Source-Directory', Accept: 'application/vnd.github+json' };
const saved = new Map([...snapshot.monthly, ...snapshot.weekly, ...snapshot.overall]
  .map(project => [project.name.toLowerCase(), project as GithubProject]));

async function json(url: string) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(4500) });
  if (!response.ok) throw new Error('GitHub API unavailable');
  return response.json();
}

async function trending(period: GithubPeriod) {
  const response = await fetch('https://github.com/trending?since=' + period, { signal: AbortSignal.timeout(4500) });
  if (!response.ok) throw new Error('GitHub Trending unavailable');
  const rows = readTrending(await response.text(), period);
  const projects = await Promise.all(rows.map(async ({ name, gains }) => {
    const project = await json('https://api.github.com/repos/' + name).then(repository)
      .catch(() => saved.get(name.toLowerCase()) ?? null);
    return project && { ...project, gains };
  }));
  return projects.filter(project => project !== null).slice(0, 10);
}

const refresh = unstable_cache(async () => {
  const [overall, weekly, monthly] = await Promise.allSettled([
    json(search).then(data => rankOverall(Array.isArray(data?.items) ? data.items : [], Date.now())),
    trending('weekly'), trending('monthly'),
  ]);
  const date = new Date().toISOString();
  const resolve = (current: PromiseSettledResult<GithubProject[]>, previous: GithubProject[]) =>
    current.status === 'fulfilled' && current.value.length === 10 ? { projects: current.value, date }
      : { projects: previous, date: snapshot.updated };
  return {
    overall: resolve(overall, snapshot.overall),
    weekly: resolve(weekly, snapshot.weekly),
    monthly: resolve(monthly, snapshot.monthly),
  };
}, ['public-github-rankings-v1'], { revalidate: refreshInterval });

export const getGithubRankings = refresh;
