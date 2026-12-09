'use client';
import { freeAccess } from '@/lib/features/free-access';

import { useEffect, useRef, useState } from 'react';
import { canvasBlob, downloadArtwork, drawGiftFrame, GIFT_THEMES, type GiftTheme } from '@/lib/gifts/artwork';
import { formatGiftPrice, GIFT_PRODUCTS } from '@/lib/gifts/catalog';

function drawProduct(canvas: HTMLCanvasElement, theme: GiftTheme, product: number, days: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawGiftFrame(ctx, theme, 1080, 1350);
  ctx.fillStyle = theme.ink;
  ctx.textAlign = 'center';
  ctx.font = '700 76px ' + theme.font;
  ctx.fillText(['Feliz Navidad', 'Calendario dorado', 'Amigo Secreto', 'Nuestro recuerdo'][product], 540, 370, 850);
  ctx.fillStyle = theme.accent;
  ctx.font = '500 36px system-ui';
  ctx.fillText(theme.label, 540, 448);
  if (product === 1) {
    const columns = days <= 12 ? 4 : 6;
    const stepX = 124;
    const stepY = Math.min(93, 565 / Math.ceil(days / columns));
    for (let i = 0; i < days; i++) {
      const x = 540 - columns * stepX / 2 + i % columns * stepX;
      const y = 535 + Math.floor(i / columns) * stepY;
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.roundRect(x + 8, y, 108, stepY - 8, 15);
      ctx.fill();
      ctx.fillStyle = '#302617';
      ctx.font = '700 ' + Math.min(35, stepY / 2) + 'px system-ui';
      ctx.fillText(String(i + 1), x + 62, y + stepY * .64);
    }
  } else if (product === 2) {
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(145, 540, 790, 450);
    ctx.font = '700 58px ' + theme.font;
    ctx.fillText('Estás invitado', 540, 686);
    ctx.fillStyle = theme.ink;
    ctx.font = '400 36px system-ui';
    ctx.fillText('Intercambio de Navidad', 540, 778);
    ctx.fillText('22 de diciembre · S/ 30 sugeridos', 540, 852);
  } else {
    ctx.fillRect(335, 720, 410, 260);
    ctx.fillRect(315, 685, 450, 47);
    ctx.fillStyle = theme.background;
    ctx.fillRect(510, 685, 60, 297);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 19;
    ctx.beginPath();
    ctx.ellipse(470, 647, 80, 40, Math.PI / 4, 0, 2 * Math.PI);
    ctx.ellipse(610, 647, 80, 40, -Math.PI / 4, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = theme.ink;
  ctx.font = '600 26px system-ui';
  ctx.fillText('VISTA PREVIA · CITAFUEGO GIFTS', 540, 1190);
}

export function PremiumPreview({prices}: {prices:readonly {sku:string;amountMinor:number}[]}) {
  const [product, setProduct] = useState(0);
  const [theme, setTheme] = useState(0);
  const [days, setDays] = useState(24);
  const [notice, setNotice] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const surface = canvas.current;
    if (surface) drawProduct(surface, GIFT_THEMES[product === 1 ? 4 : theme], product, days);
  }, [product, theme, days]);
  return <section className="giftPanel">
    <fieldset className="creativeProductList">
      <legend>Elige una vista previa</legend>
      {GIFT_PRODUCTS.map(({ sku, name, amountMinor }, index) => <label key={sku}><input type="radio" name="producto" checked={product === index} onChange={() => { setProduct(index); setNotice(''); }} /><span>{name} · {freeAccess ? 'Gratis' : formatGiftPrice(prices.find(offer=>offer.sku===sku)?.amountMinor ?? amountMinor)}</span></label>)}
    </fieldset>
    <p>{freeAccess ? 'Aplica los temas gratis desde la opción Administrar de tu regalo.' : 'Las mejoras se compran desde la opción Administrar de tu regalo.'}</p>
    {product !== 1 && <label>Tema<select value={theme} onChange={(event) => setTheme(Number(event.target.value))}>{GIFT_THEMES.map((style, i) => <option key={style.id} value={i}>{style.label}</option>)}</select></label>}
    {product === 1 && <label>Casillas de la vista previa<input type="number" min={1} max={31} value={days} onChange={(event) => setDays(Math.max(1, Math.min(31, Number(event.target.value))))} /></label>}
    <div className="creativeArtwork" key={product + '-' + theme} data-animate="true"><canvas ref={canvas} width={1080} height={1350} role="img" aria-label="Vista previa de la plantilla con contenido de ejemplo" /></div>
    <button type="button" className="ghostButton" onClick={async () => {
      if (!canvas.current) return;
      try { downloadArtwork(await canvasBlob(canvas.current), 'citafuego-vista-previa.png'); }
      catch { setNotice('No se pudo descargar la vista previa.'); }
    }}>Descargar imagen de muestra</button>
    <p role="status">{notice}</p>
  </section>;
}
