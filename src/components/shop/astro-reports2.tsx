'use client';

import { stampEditionCanvas, usePurchasedEdition } from '@/components/shop/purchased-edition';
import { editionFilename } from '@/lib/shop/edition-number';
import { canvas2d, canvasBlob, downloadBlob } from '@/lib/local-tools/shared';
import { useState } from 'react';
import QRCode from 'qrcode';

function vcardText(value: string) {
  return value.trim().replace(/\\/g, '\\\\').replace(/\r?\n|\r/g, '\\n').replace(/([;,])/g, '\\$1');
}

function foldVcardLine(line: string) {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const char of line) {
    const width = encoder.encode(char).length;
    if (bytes + width > 75) { result += '\r\n '; bytes = 1; }
    result += char;
    bytes += width;
  }
  return result;
}

export function BusinessCard(){
  const edition = usePurchasedEdition();
  const [name,setName]=useState('');
  const [role,setRole]=useState('');
  const [phone,setPhone]=useState('');
  const [email,setEmail]=useState('');
  const [site,setSite]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function download() {
    if (!name.trim() || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const website=site.trim() ? new URL(site.trim()) : undefined;
      if (website && !['http:', 'https:'].includes(website.protocol)) throw new Error('Usa un sitio web con HTTP o HTTPS.');
      const lines=[
        'BEGIN:VCARD', 'VERSION:3.0', 'FN:' + vcardText(name), 'N:;' + vcardText(name) + ';;;',
        role.trim() && 'TITLE:' + vcardText(role), phone.trim() && 'TEL:' + vcardText(phone),
        email.trim() && 'EMAIL:' + vcardText(email), website && 'URL:' + vcardText(website.href),
        edition && 'NOTE:' + vcardText(edition), 'END:VCARD',
      ];
      const card=lines.filter((line): line is string=>Boolean(line)).map(foldVcardLine).join('\r\n')+'\r\n';
      const qr=new Image();
      qr.src=await QRCode.toDataURL(card,{margin:4,width:312,errorCorrectionLevel:'M'});
      await qr.decode();

      const width=1016, height=638;
      const {canvas,context}=canvas2d(width,height);
      context.fillStyle='#28342e';
      context.fillRect(0,0,width,height);
      context.fillStyle='#e8c7a9';
      context.fillRect(56,64,100,6);
      context.fillStyle='#fffdf6';
      context.font='bold 59px system-ui';
      context.fillText(name.trim(),56,162,565);
      context.font='31px system-ui';
      context.fillText(role.trim(),56,219,555);
      context.font='26px system-ui';
      for (const [index,line] of [phone,email,website?.href ?? ''].filter(Boolean).entries()) {
        context.fillText(line.trim(),56,304+index*42,555);
      }
      context.drawImage(qr,648,93);
      context.font='22px system-ui';
      context.fillText('Escanea para guardar el contacto',648,445,312);
      stampEditionCanvas(canvas, edition);
      const png=await canvasBlob(canvas,'image/png');
      canvas.width=0;
      const { default: JSZip }=await import('jszip');
      const zip=new JSZip();
      zip.file(editionFilename('tarjeta-presentacion.png',edition),png);
      zip.file(editionFilename('contacto.vcf',edition),card);
      downloadBlob({name:editionFilename('tarjeta-y-contacto.zip',edition),blob:await zip.generateAsync({type:'blob'})});
      setNotice('ZIP preparado con la tarjeta PNG y el contacto VCF.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo generar la tarjeta.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="giftPanel">
    <label>Nombre<input value={name} maxLength={80} required onChange={e=>setName(e.target.value)}/></label>
    <label>Cargo<input value={role} maxLength={90} onChange={e=>setRole(e.target.value)}/></label>
    <div className="giftRow2">
      <label>Teléfono<input type="tel" maxLength={35} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
      <label>Email<input type="email" maxLength={100} value={email} onChange={e=>setEmail(e.target.value)}/></label>
    </div>
    <label>Sitio web<input type="url" value={site} maxLength={135} onChange={e=>setSite(e.target.value)} placeholder="https://…"/></label>
    <button type="button" className="ctaButton" disabled={busy || !name.trim()} onClick={download}>{busy?'Generando…':'Descargar ZIP (PNG + vCard)'}</button>
    {notice?<p className="giftHint" role="status">{notice}</p>:null}
    <p className="giftHint">El QR incluye el contacto. Todo se genera en tu navegador.</p>
  </div>;
}
