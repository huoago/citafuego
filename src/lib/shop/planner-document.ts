import { jsPDF } from 'jspdf';

const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const days = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];

type PlannerOptions = {
  year: number;
  calendar: boolean;
  title?: string;
  sample?: boolean;
  photo?: { jpeg: Uint8Array; width: number; height: number };
};

export function makePlannerPdf({ year, calendar, title, sample, photo }: PlannerOptions) {
  if (!Number.isInteger(year) || year < 2024 || year > 2035) throw new Error('Elige un año entre 2024 y 2035.');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const width = 210;
  const height = 297;
  const margin = 16;
  const content = width - 2 * margin;
  const name = title?.trim() || (calendar ? 'Mi calendario' : 'Agenda');
  doc.setProperties({ title: `${name} ${year}`, subject: 'Calendario A4', author: 'CitaFuego' });

  if (!sample) {
    doc.setDrawColor(114, 73, 100);
    doc.setLineWidth(0.55);
    doc.rect(margin, margin, content, height - 2 * margin);
    doc.setFont('times', 'bold');
    doc.setFontSize(30);
    doc.setTextColor(53, 34, 52);
    doc.text(doc.splitTextToSize(`${name} ${year}`, 155), width / 2, photo ? 68 : 119, { align: 'center' });
    if (photo) {
      const scale = Math.min(162 / photo.width, 109 / photo.height);
      doc.addImage(photo.jpeg, 'JPEG', (width - photo.width * scale) / 2, 114, photo.width * scale, photo.height * scale);
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(calendar ? 'Calendario · 12 meses' : '12 meses · Planificador semanal', width / 2, 251, { align: 'center' });
  }

  for (let month = 0; month < (sample ? 1 : 12); month++) {
    if (!sample) doc.addPage();
    const top = 62;
    const rowHeight = 26;
    const colWidth = content / 7;
    const firstDay = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    doc.setTextColor(53, 34, 52);
    doc.setFont('times', 'bold');
    doc.setFontSize(27);
    doc.text(`${months[month]} ${year}`, margin, 31);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    if (sample) doc.text('Muestra · Enero', width - margin, 43, { align: 'right' });
    doc.setDrawColor(185, 171, 179);
    doc.setLineWidth(0.22);

    for (let column = 0; column < 7; column++) {
      doc.text(days[column], margin + colWidth * (column + 0.5), 56, { align: 'center' });
      for (let row = 0; row < 6; row++) {
        const x = margin + colWidth * column;
        const y = top + rowHeight * row;
        if (column >= 5) {
          doc.setFillColor(247, 242, 245);
          doc.rect(x, y, colWidth, rowHeight, 'FD');
        } else {
          doc.rect(x, y, colWidth, rowHeight);
        }
        const day = row * 7 + column - firstDay + 1;
        if (day >= 1 && day <= lastDay) doc.text(String(day), x + 3, y + 6);
      }
    }
    doc.text('Notas', margin, 230);
    for (const y of [239, 249, 259, 269]) doc.line(margin, y, width - margin, y);
  }

  if (!sample && !calendar) {
    doc.addPage();
    doc.setTextColor(53, 34, 52);
    doc.setFont('times', 'bold');
    doc.setFontSize(25);
    doc.text('Planificador semanal', margin, 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Semana del __________________ al __________________', margin, 42);
    for (const [index, day] of days.entries()) {
      const y = 52 + index * 31;
      doc.roundedRect(margin, y, content, 26, 2, 2);
      doc.text(day, margin + 4, y + 8);
      doc.line(margin + 19, y + 11, width - margin - 5, y + 11);
      doc.line(margin + 19, y + 20, width - margin - 5, y + 20);
    }
  }
  return doc;
}
