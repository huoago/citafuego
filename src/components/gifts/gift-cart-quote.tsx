'use client';
import { useState } from 'react';
import { GIFT_PRODUCTS, formatGiftPrice } from '@/lib/gifts/catalog';

export function GiftCartQuote() {
  const [items, setItems] = useState<string[]>([]);
  const [total, setTotal] = useState<number|null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function update() {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch('/api/gifts/cart/quote', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ skus:items }),
      });
      const quote = await response.json();
      if (!response.ok || !Number.isSafeInteger(quote.amountMinor)) throw Error('invalid quote');
      setTotal(quote.amountMinor);
    } catch { setError(true); setTotal(null); }
    finally { setBusy(false); }
  }
  return <section className="giftPanel">
    <h2>Calcula el importe de varios regalos</h2>
    <fieldset className="creativeProductList">
      <legend>Elige qué regalos quieres incluir</legend>
      {GIFT_PRODUCTS.map(({sku,name,amountMinor})=><label key={sku}><input type="checkbox" disabled={busy} checked={items.includes(sku)} onChange={event=>{
        setItems(event.target.checked ? [...items, sku] : items.filter(item=>item!==sku));
        setTotal(null); setError(false);
      }}/>{name} · {formatGiftPrice(amountMinor)}</label>)}
    </fieldset>
    <button className="ghostButton" type="button" disabled={busy||items.length===0} onClick={update}>Calcular total en soles</button>
    {total!==null && <p role="status">Total del catálogo {formatGiftPrice(total)}. Pago no disponible.</p>}
    {error && <p role="alert">No se pudo calcular el importe. Inténtalo otra vez.</p>}
  </section>;
}
