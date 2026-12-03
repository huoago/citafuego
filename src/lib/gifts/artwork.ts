export const GIFT_THEMES = [
  { id: 'royal', label: 'Navidad real', background: '#1b284d', accent: '#ffd16e', ink: '#feefcf', mark: '✦', font: 'Georgia, serif', motif: 'stars' },
  { id: 'crystal', label: 'Cristal de invierno', background: '#144c62', accent: '#9be6f1', ink: '#f2fcff', mark: '❄', font: 'system-ui, sans-serif', motif: 'snow' },
  { id: 'night', label: 'Noche de Navidad', background: '#142f26', accent: '#90d7a4', ink: '#effaed', mark: '◆', font: 'Georgia, serif', motif: 'trees' },
  { id: 'ruby', label: 'Rojo de gala', background: '#681e36', accent: '#ffacaa', ink: '#fff3e8', mark: '✿', font: 'Georgia, serif', motif: 'ribbons' },
  { id: 'gold', label: 'Nieve dorada', background: '#372c24', accent: '#f5c970', ink: '#fff2d0', mark: '✧', font: 'system-ui, sans-serif', motif: 'frames' },
] as const;
export type GiftTheme = typeof GIFT_THEMES[number];

export function wrapArtworkText(ctx: CanvasRenderingContext2D, raw: string, width: number): string[] {
  const lines: string[] = [];
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  for (const paragraph of raw.replace(/\r\n?/g, '\n').split('\n')) {
    let line = '';
    for (const word of paragraph.split(/ +/u).filter(Boolean)) {
      const candidate = line ? line + ' ' + word : word;
      if (ctx.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const { segment } of segmenter.segment(word)) {
        if (line && ctx.measureText(line + segment).width > width) {
          lines.push(line);
          line = '';
        }
        line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function drawGiftFrame(ctx: CanvasRenderingContext2D, theme: GiftTheme, width: number, height: number) {
  const scale = width / 1080;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, theme.background);
  gradient.addColorStop(1, '#111421');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2 * scale;
  ctx.strokeRect(30 * scale, 30 * scale, width - 60 * scale, height - 60 * scale);
  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = theme.accent;
  ctx.textAlign = 'center';
  for (let i = 0; i < 18; i++) {
    const x = (55 + (i * 157) % 970) * scale;
    const y = i < 9 ? (60 + (i * 37) % 130) * scale : height - (60 + (i * 37) % 130) * scale;
    ctx.font = (18 + (i * 11) % 52) * scale + 'px system-ui';
    ctx.fillText(theme.mark, x, y);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

export function canvasBlob(canvas: HTMLCanvasElement, type = 'image/png', quality = 0.92) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo crear la imagen.')), type, quality);
  });
}

export function downloadArtwork(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function artworkPdf(pages: HTMLCanvasElement[]) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const [index, page] of pages.entries()) {
    if (index) doc.addPage();
    const factor = Math.min(210 / page.width, 297 / page.height);
    const width = page.width * factor;
    const height = page.height * factor;
    doc.addImage(page.toDataURL('image/jpeg', 0.88), 'JPEG', (210 - width) / 2, (297 - height) / 2, width, height);
  }
  return doc.output('blob');
}
