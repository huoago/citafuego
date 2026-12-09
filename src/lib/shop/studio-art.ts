import { z } from 'zod';
import { createHash, randomBytes } from 'node:crypto';
import { DESIGN_EDITIONS } from './studio-products.ts';

const clean = (limit: number) => z.string().trim().min(1).max(limit)
  .refine((value) => Array.from(value).every((character) => {
    const point = character.codePointAt(0)!;
    return point === 9 || point === 10 || point === 13 || (point >= 32 && point < 0xfffe) || point >= 0x10000;
  }));
export const studioDesignBrief = z.object({ recipient: clean(42), message: clean(180), date: clean(32).optional(),
  style: z.enum(['calido', 'nocturno', 'botanico']) });

export type DesignBrief = { recipient: string; message: string; date?: string; style: 'calido' | 'nocturno' | 'botanico' };

const palettes = {
  calido: ['#fff2dc', '#944b37', '#a05e45'],
  nocturno: ['#141931', '#f5e7bd', '#d8aefc'],
  botanico: ['#edf5e8', '#284c39', '#376d54'],
};

function xml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

function wrap(text: string, width: number) {
  const rows: string[] = [];
  let row = '';
  for (const char of text.replace(/\s+/gu, ' ').trim()) {
    row += char;
    if (Array.from(row).length < width) continue;
    const space = row.lastIndexOf(' ');
    if (space > width / 2) {
      rows.push(row.slice(0, space));
      row = row.slice(space + 1);
    } else {
      rows.push(row.trim());
      row = '';
    }
  }
  if (row.trim()) rows.push(row.trim());
  return rows;
}

export function generateStudioArtwork(sku: string, brief: DesignBrief, randomness = randomBytes(48)) {
  const edition = DESIGN_EDITIONS.find((product) => product.sku === sku);
  if (!edition) throw new Error('unknown_design');
  const [background, foreground, accent] = palettes[brief.style];
  const ornaments = Array.from({ length: 16 }, (_, index) => {
    const x = 35 + randomness[index * 3] * 4;
    const y = (index < 8 ? 28 : 42) + randomness[index * 3 + 1] * 0.65;
    const radius = 3 + randomness[index * 3 + 2] * 0.22;
    const vertical = index < 8 ? y : 1320 - y;
    return sku === 'STUDIO_CARD'
      ? '<circle cx="' + x + '" cy="' + vertical + '" r="' + radius + '" opacity=".52"/>'
      : '<rect x="' + x + '" y="' + vertical + '" width="' + radius + '" height="' + radius
        + '" rx="3" transform="rotate(' + (index * 23) + ' ' + x + ' ' + vertical + ')" opacity=".52"/>';
  }).join('');
  const name = wrap(brief.recipient, 20).map((line, index) =>
    '<text y="' + (435 + index * 92) + '" font-size="78">' + xml(line) + '</text>').join('');
  const lines = wrap(brief.message, 33).map((line, index) =>
    '<text y="' + (695 + index * 53) + '" font-size="38">' + xml(line) + '</text>').join('');
  const artwork = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1320" width="1080" height="1320">'
    + '<rect width="1080" height="1320" fill="' + background + '"/>'
    + '<g fill="' + accent + '">' + ornaments + '</g>'
    + '<rect x="72" y="184" width="936" height="952" rx="35" fill="none" stroke="' + accent + '" stroke-width="3"/>'
    + '<g text-anchor="middle" x="540" fill="' + foreground + '" font-family="Georgia,serif">'
    + '<text x="540" y="296" font-size="32" letter-spacing="3">' + edition.occasion + '</text>'
    + '<g text-anchor="middle">' + (name + lines).replaceAll('<text y=', '<text x="540" y=') + '</g>'
    + '<text x="540" y="1078" font-size="30">' + xml(brief.date ?? '') + '</text></g></svg>';
  return { artwork, sha256: createHash('sha256').update(artwork).digest('hex') };
}
