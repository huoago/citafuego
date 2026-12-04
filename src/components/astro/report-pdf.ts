type ReportSection = { title: string; lines: string[] };

export async function downloadAstroReport(title: string, subtitle: string, sections: ReportSection[], slug: string) {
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
    const lines = pdf.splitTextToSize(text, 174) as string[];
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
  y += 6;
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
    pdf.text(String(page), 192, 285, { align: 'right' });
  }
  pdf.save(`citafuego-${slug}.pdf`);
}
