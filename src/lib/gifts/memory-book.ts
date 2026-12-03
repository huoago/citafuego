import { drawGiftFrame, wrapArtworkText, type GiftTheme } from './artwork';

export type MemoryBook = {
  title: string;
  date: string;
  occasion: string;
  entries: { label: string; body: string }[];
  photos?: CanvasImageSource[];
  theme: GiftTheme;
};

export function renderMemoryBook(book: MemoryBook, width = 1240, height = 1754): HTMLCanvasElement[] {
  const makePage = () => {
    const page = document.createElement('canvas');
    page.width = width;
    page.height = height;
    const context = page.getContext('2d');
    if (!context) throw new Error('Canvas no está disponible.');
    drawGiftFrame(context, book.theme, width, height);
    return { page, context };
  };
  const scale = width / 1080;
  const margin = 96 * scale;
  const font = book.theme.font;
  const textWidth = width - margin * 2;
  const usableHeight = height - 153 * scale;
  const heading = (ctx: CanvasRenderingContext2D, title: string, subtitle: string) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = book.theme.ink;
    ctx.font = '700 ' + 62 * scale + 'px ' + font;
    const titleLines = wrapArtworkText(ctx, title, textWidth);
    const firstY = height / 2 - (titleLines.length - 1) * 37 * scale;
    titleLines.forEach((line, i) => ctx.fillText(line, width / 2, firstY + i * 74 * scale));
    ctx.fillStyle = book.theme.accent;
    ctx.font = '600 ' + 30 * scale + 'px system-ui';
    ctx.fillText(subtitle, width / 2, firstY + titleLines.length * 74 * scale, textWidth);
  };

  const cover = makePage();
  heading(cover.context, book.title, [book.occasion, book.date].filter(Boolean).join(' · '));
  const pages = [cover];
  let current = makePage();
  let y = 157 * scale;
  function addPage() {
    if (y > 157 * scale) pages.push(current);
    current = makePage();
    y = 157 * scale;
  }
  function addLine(line: string, weight: number, size: number, color: string) {
    const lineHeight = Math.round(size * 1.35) * scale;
    if (y + lineHeight > usableHeight) addPage();
    current.context.fillStyle = color;
    current.context.font = weight + ' ' + size * scale + 'px ' + font;
    current.context.fillText(line, margin, y + size * scale);
    y += lineHeight;
  }
  for (const entry of book.entries) {
    current.context.font = '700 ' + 30 * scale + 'px ' + font;
    const labels = wrapArtworkText(current.context, entry.label, textWidth);
    current.context.font = '400 ' + 36 * scale + 'px ' + font;
    const lines = wrapArtworkText(current.context, entry.body, textWidth);
    if (y + (labels.length * 41 + 49) * scale > usableHeight) addPage();
    for (const label of labels) addLine(label, 700, 30, book.theme.accent);
    for (const line of lines) addLine(line, 400, 36, book.theme.ink);
    y += 30 * scale;
  }
  if (y > 157 * scale) pages.push(current);
  for (const photo of book.photos ?? []) {
    const page = makePage();
    const size = 'naturalWidth' in photo
      ? { width: Number(photo.naturalWidth), height: Number(photo.naturalHeight) }
      : photo as { width: number; height: number };
    if (!size.width || !size.height) continue;
    const ratio = Math.min(textWidth / size.width, (height - 300 * scale) / size.height);
    const x = (width - size.width * ratio) / 2;
    const top = (height - size.height * ratio) / 2;
    page.context.drawImage(photo, x, top, size.width * ratio, size.height * ratio);
    pages.push(page);
  }
  const back = makePage();
  heading(back.context, 'Nuestro recuerdo', 'CitaFuego Gifts');
  pages.push(back);
  return pages.map(({ page, context }, i) => {
    context.fillStyle = book.theme.ink;
    context.font = '500 ' + 24 * scale + 'px system-ui';
    context.textAlign = 'center';
    context.fillText((i + 1) + ' / ' + pages.length, width / 2, height - 58 * scale);
    return page;
  });
}
