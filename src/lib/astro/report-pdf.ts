import { astrologyEntertainment } from './disclosures.ts';
import type { ReportSection } from './cultural-reports';

type PdfOptions = { edition?: string; wheel?: { ascendant: { longitude: number }; positions: { longitude: number }[] } };

export async function buildAstroPdf(title: string, subtitle: string, sections: ReportSection[], options: PdfOptions = {}) {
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

  pdf.setProperties({ title, author:'CitaFuego Astro',...(options.edition?{subject:options.edition}:{}) });
  if(options.edition) {
    const {toDataURL}=await import('qrcode');
    const checkUrl='https://citafuego.com/shop/verify?n='+options.edition;
    const qr=await toDataURL(checkUrl,{width:176,margin:2,errorCorrectionLevel:'M'});
    pdf.setFillColor(34,28,51);
    pdf.rect(0,0,210,297,'F');
    pdf.setFillColor(240,170,110);
    pdf.rect(18,21,39,2,'F');
    pdf.setTextColor(255,248,240);
    y=37;
    write('CITAFUEGO ASTRO',12,true);
    y+=11;
    write(title,28,true);
    y+=6;
    write(subtitle,13);
    y+=9;
    pdf.setTextColor(252,189,145);
    write('EDICIÓN DIGITAL PERSONAL',11,true);
    write(options.edition,10);
    y+=11;
    pdf.setTextColor(255,248,240);
    write('Contenido',12,true);
    for(const section of sections.slice(0,7)) write(section.title,10);
    if(sections.length>7) write('Más secciones en las páginas siguientes.',9);
    pdf.addImage(qr,'PNG',18,228,33,33);
    pdf.link(18,228,33,33,{url:checkUrl});
    pdf.setFont('helvetica','normal');
    pdf.setFontSize(9);
    pdf.text('Abre la cámara para verificar el número de esta edición.',56,241);
    pdf.textWithLink('citafuego.com/shop/verify',56,248,{url:checkUrl});
    pdf.addPage();
    y=20;
  }
  if(title==='Informe astrológico 2027' && sections.some(s=>s.title==='Diciembre')){
    const {annualPages}=await import('./annual-pages.ts');
    annualPages(pdf,subtitle,sections);
  } else {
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
    write(astrologyEntertainment.es, 10);
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
    pdf.setPage(page);
    pdf.setFont('helvetica', 'normal');
    if(options.edition&&page===1) pdf.setTextColor(255,248,240);
    else pdf.setTextColor(46,44,57);
    pdf.setFontSize(9);
    if (options.edition) pdf.text(options.edition, 18, 285);
    pdf.text(String(page), 192, 285, { align: 'right' });
  }
  return pdf.output('arraybuffer');
}
