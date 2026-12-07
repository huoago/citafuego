'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { jsPDF } from 'jspdf';
import { editionFilename } from '@/lib/shop/edition-number';

const EditionContext = createContext<string | null>(null);

export function PurchasedEdition({ edition, children }: { edition: string; children: ReactNode }) {
  return <EditionContext.Provider value={edition}>{children}</EditionContext.Provider>;
}

export function usePurchasedEdition() {
  return useContext(EditionContext);
}

export function saveEditionPdf(doc: jsPDF, filename: string, edition: string | null) {
  if (edition) {
    doc.setProperties({ subject: edition });
    for (let page = 1; page <= doc.getNumberOfPages(); page++) {
      doc.setPage(page);
      const width = doc.internal.pageSize.getWidth();
      const height = doc.internal.pageSize.getHeight();
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setFillColor(255, 255, 255);
      doc.setTextColor(38, 38, 44);
      doc.rect(0, height - 7, width, 7, 'F');
      doc.text(edition, width / 2, height - 2.5, { align: 'center', maxWidth: width - 8 });
      doc.link(4,height-7,width-8,7,{url:'https://citafuego.com/shop/verify?n='+edition});
    }
  }
  doc.save(editionFilename(filename, edition));
}

export function stampEditionCanvas(canvas: HTMLCanvasElement, edition?: string | null) {
  if (!edition) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const fontSize = Math.max(13, Math.round(width * .019));
  const barHeight = fontSize * 2;
  context.save();
  context.resetTransform();
  context.fillStyle = '#171923';
  context.fillRect(0, height - barHeight, width, barHeight);
  context.fillStyle = '#fff';
  context.font = `${fontSize}px monospace`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(edition, width / 2, height - barHeight / 2, width - 12);
  context.restore();
}
