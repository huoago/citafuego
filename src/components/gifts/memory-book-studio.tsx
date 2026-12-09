'use client';
import { freeAccess } from '@/lib/features/free-access';

import { useRef, useState } from 'react';
import { artworkPdf, canvasBlob, downloadArtwork, GIFT_THEMES } from '@/lib/gifts/artwork';
import { editionFilename } from '@/lib/shop/edition-number';
import { stampEditionCanvas } from '@/components/shop/purchased-edition';
import { renderMemoryBook } from '@/lib/gifts/memory-book';

const occasionNames = ['Navidad', 'Amigo Secreto', 'Cumpleaños', 'Amistad', 'Año Nuevo'];
const formats = { a4: [1240, 1754], tall: [1080, 1920], square: [1080, 1080] } as const;

async function loadLocalPhoto(file: File, hd: boolean) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Usa archivos JPG, PNG o WebP de hasta 5 MB.');
  }
  const bitmap = await createImageBitmap(file, { resizeWidth: hd ? 2048 : 1280, resizeQuality: 'high' });
  return bitmap;
}

export function MemoryBookStudio({ edition, initialMessages = '' }: { edition?: string; initialMessages?: string } = {}) {
  const highResolution = freeAccess || Boolean(edition);
  const [title, setTitle] = useState('Nuestro recuerdo');
  const [occasion, setOccasion] = useState(occasionNames[0]);
  const [date, setDate] = useState('');
  const [body, setBody] = useState(initialMessages);
  const [theme, setTheme] = useState(0);
  const [format, setFormat] = useState<keyof typeof formats>('a4');
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const pages = useRef<HTMLCanvasElement[]>([]);
  const workspace = useRef<HTMLDivElement>(null);

  function show(index: number) {
    workspace.current?.replaceChildren(pages.current[index]);
    setPageIndex(index);
  }

  async function render() {
    setBusy(true);
    setNotice('');
    const photos: ImageBitmap[] = [];
    try {
      if (!title.trim() || !body.trim()) throw new Error('Escribe un título y al menos un mensaje.');
      if (!consent) throw new Error('Confirma que puedes usar el texto y las fotos y que los mensajes ya se pueden compartir.');
      if (files.length > 4) throw new Error('Elige hasta 4 fotos.');
      for (const file of files) photos.push(await loadLocalPhoto(file, highResolution));
      await document.fonts.ready;
      const [width, height] = formats[format];
      const resolution = highResolution ? 2 : 1;
      pages.current = renderMemoryBook({
        title: title.trim(),
        date,
        occasion,
        theme: GIFT_THEMES[theme],
        entries: body.trim().split(/\n{2,}/).map((message, index) => ({ label: 'Mensaje ' + (index + 1), body: message })),
        photos,
      }, width * resolution, height * resolution);
      if (edition) pages.current.forEach((page) => stampEditionCanvas(page, edition));
      setPageCount(pages.current.length);
      show(0);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo preparar la vista previa.');
    } finally {
      photos.forEach((photo) => photo.close());
      setBusy(false);
    }
  }

  async function save(asPdf: boolean) {
    setBusy(true);
    setNotice('');
    try {
      if (asPdf) downloadArtwork(await artworkPdf(pages.current), editionFilename('citafuego-album.pdf', edition));
      else downloadArtwork(await canvasBlob(pages.current[pageIndex]), editionFilename('citafuego-album-' + (pageIndex + 1) + '.png', edition));
    } catch {
      setNotice('No se pudo descargar el archivo.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="giftPanel">
    <label>Título<input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} /></label>
    <div className="giftRow2">
      <label>Ocasión<select value={occasion} onChange={(event) => setOccasion(event.target.value)}>{occasionNames.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label>Fecha<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
    </div>
    <label>Mensajes que puedes compartir<textarea rows={8} maxLength={highResolution ? 14000 : 3400} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Deja una línea en blanco entre mensajes." /></label>
    <label>Fotos autorizadas (hasta 4)<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /></label>
    <div className="giftRow2">
      <label>Estilo<select value={theme} onChange={(event) => setTheme(Number(event.target.value))}>{GIFT_THEMES.map((item, index) => <option value={index} key={item.id}>{item.label}</option>)}</select></label>
      <label>Formato de imagen<select value={format} onChange={(event) => setFormat(event.target.value as keyof typeof formats)}><option value="a4">Vertical para imprimir</option><option value="tall">Historia · 1080 × 1920</option><option value="square">Cuadrado · 1080 × 1080</option></select></label>
    </div>
    <label className="checkboxRow"><input type="checkbox" checked={consent} onChange={(event) => {
      setConsent(event.target.checked);
      if (!event.target.checked) {
        pages.current = [];
        workspace.current?.replaceChildren();
        setPageCount(0);
      }
    }} /><span>Tengo autorización para usar estos textos y fotos y los mensajes ya se pueden compartir.</span></label>
    <button type="button" className="ctaButton" disabled={busy} onClick={render}>Generar vista previa</button>
    <p role="status">{notice}</p>
    <div className="creativeArtwork" ref={workspace} role="img" aria-label="Vista previa de la página del álbum" />
    {pageCount > 0 && <div className="marketingActions">
      <button className="ghostButton" disabled={busy || pageIndex === 0} onClick={() => show(pageIndex - 1)}>Anterior</button>
      <span>{pageIndex + 1} / {pageCount}</span>
      <button className="ghostButton" disabled={busy || pageIndex + 1 === pageCount} onClick={() => show(pageIndex + 1)}>Siguiente</button>
      <button className="ghostButton" disabled={busy} onClick={() => save(false)}>PNG de esta página</button>
      <button className="ghostButton" disabled={busy} onClick={() => save(true)}>PDF A4 completo</button>
    </div>}
  </section>;
}
