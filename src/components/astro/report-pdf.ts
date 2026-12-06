import { editionFilename } from '@/lib/shop/edition-number';
import type { ReportSection } from '@/lib/astro/cultural-reports';

type PdfOptions = { edition?: string; wheel?: { ascendant: { longitude: number }; positions: { longitude: number }[] } };

export async function downloadAstroReport(title: string, subtitle: string, sections: ReportSection[], slug: string, options: PdfOptions = {}) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF();
  let y = 20;

  function reserve(height: number) {
    if (y + height <= 275) return;
    pdf.addPage();
    y = 20;
  }

  function write(text: string, size: number, bold = false) {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text.replaceAll('→', '>').replaceAll('′', "'"), 174) as string[];
    const lineHeight = size * 0.44;
    for (const line of lines) {
      reserve(lineHeight);
      pdf.text(line, 18, y);
      y += lineHeight;
    }
  }

  pdf.setProperties({ title, author: 'CitaFuego Astro' });
  pdf.setTextColor(34, 37, 45);
  write('CitaFuego Astro', 11, true);
  y += 4;
  write(title, 22, true);
  write(subtitle, 11);
  if (options.edition) write(`Edición de compra ${options.edition}`, 9);
  y += 6;
  if (options.wheel) {
    reserve(95);
    const center = y + 43;
    const point = (longitude: number, radius: number) => {
      const angle = Math.PI * (180 + options.wheel!.ascendant.longitude - longitude) / 180;
      return [105 + radius * Math.cos(angle), center + radius * Math.sin(angle)] as const;
    };
    pdf.setDrawColor(95, 73, 115);
    pdf.circle(105, center, 41);
    pdf.circle(105, center, 34);
    for (let i = 0; i < 12; i++) {
      pdf.line(...point(i * 30, 34), ...point(i * 30, 41));
      pdf.setFontSize(7);
      pdf.text(String(i + 1), ...point(i * 30 + 15, 37), { align: 'center' });
    }
    options.wheel.positions.forEach((planet, index) => {
      const inner = point(planet.longitude, 28 - index * 1.65);
      pdf.line(...point(planet.longitude, 34), ...inner);
      pdf.setFillColor(252, 243, 250);
      pdf.circle(...inner, 2.6, 'FD');
      pdf.text(String(index + 1), inner[0], inner[1] + .8, { align: 'center' });
    });
    y += 90;
    write('Anillo exterior: signos desde Aries. Marcadores interiores: planetas en orden de la tabla.', 9);
  }
  for (const section of sections) {
    reserve(20);
    write(section.title, 14, true);
    y += 2;
    section.lines.forEach(line => write(line, 11));
    y += 6;
  }
  write('Lectura simbólica para entretenimiento cultural y reflexión personal.', 10);
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    if (options.edition) pdf.text(options.edition, 18, 285);
    pdf.text(String(page), 192, 285, { align: 'right' });
  }
  pdf.save(editionFilename(`citafuego-${slug}.pdf`, options.edition));
}
