const numberOf = (n) => Math.max(0, Number(n) || 0);
const namePattern = /^[\w.-]+\/[\w.-]+$/;
const commonLicenses = /^(?:MIT(?:-0)?|Apache-2\.0|BSD-[23]-Clause|(?:A|L)?GPL-[23]\.0(?:-only|-or-later)?|MPL-2\.0|ISC|Unlicense|CC0-1\.0|CC-BY(?:-SA)?-4\.0|Zlib|0BSD|BSL-1\.0|EUPL-1\.2|OFL-1\.1)$/;

export function repository(item) {
  if (!namePattern.test(item?.full_name ?? '') || !commonLicenses.test(item?.license?.spdx_id ?? '') || item.archived) return null;
  return {
    name: item.full_name,
    description: typeof item.description === 'string' ? item.description : '',
    stars: numberOf(item.stargazers_count),
    forks: numberOf(item.forks_count),
    license: item.license.spdx_id,
    language: typeof item.language === 'string' ? item.language : null,
    pushed: typeof item.pushed_at === 'string' ? item.pushed_at : null,
  };
}

export function rankOverall(items, now) {
  const candidates = items.map(repository).filter(Boolean);
  const mostStars = Math.max(1, ...candidates.map(item => item.stars));
  const mostForks = Math.max(1, ...candidates.map(item => item.forks));
  return candidates.map(item => {
    const days = item.pushed ? (now - Date.parse(item.pushed)) / 86400000 : Infinity;
    const recent = Number.isFinite(days) ? 1 - Math.min(180, Math.max(0, days)) / 180 : 0;
    return { ...item, score: Math.round(10 * (70 * item.stars / mostStars + 20 * item.forks / mostForks + 10 * recent)) / 10 };
  }).sort((a, b) => b.score - a.score || b.stars - a.stars || a.name.localeCompare(b.name)).slice(0, 10);
}

export function readTrending(html, period) {
  const result = new Map();
  for (const [, article] of html.matchAll(/<article\b[^>]*\bBox-row\b[^>]*>([\s\S]*?)<\/article>/g)) {
    const name = article.match(/<h2\b[^>]*>\s*<a\b[^>]*href="\/([\w.-]+\/[\w.-]+)"/)?.[1];
    const gains = article.match(period === 'weekly' ? /([\d,]+)\s+stars this week/ : /([\d,]+)\s+stars this month/)?.[1];
    if (name && gains) result.set(name, Number(gains.replaceAll(',', '')));
  }
  return Array.from(result, ([name, gains]) => ({ name, gains }));
}
