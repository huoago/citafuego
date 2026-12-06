import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { GIFT_PRODUCTS, formatGiftPrice, giftCheckoutEnabled } from '@/lib/gifts/catalog';

const giftPrices = GIFT_PRODUCTS.map(({ amountMinor }) => amountMinor);

export const metadata: Metadata = publicMetadata({
  title: 'Política de pagos y reembolsos',
  description: `Condiciones de los productos de pago de CitaFuego: Impulso de perfil S/6.99 y regalos digitales (${formatGiftPrice(Math.min(...giftPrices))} a ${formatGiftPrice(Math.max(...giftPrices))}) con Yape/Mercado Pago. Pago único, sin renovación automática.`,
  path: '/reembolsos',
});

export default function RefundsPage() {
  return <main className="legalPage">
    <p className="eyebrow">Pagos · Versión 2026-12-03</p>
    <h1>Política de pagos y reembolsos</h1>
    <p>Esta política aplica a los productos de pago de CitaFuego, vendidos con <strong>Yape</strong> a través de <strong>Mercado Pago</strong> en soles (PEN). Ninguno es una suscripción y ninguno se renueva automáticamente.</p>

    <h2>1. Productos</h2>
    <ul>
      <li><strong>Impulso de perfil – 7 días</strong> (BOOST_7D): S/6.99.</li>
      {GIFT_PRODUCTS.filter(({ sku }) => giftCheckoutEnabled(sku)).map(({ sku, name, amountMinor }) => (
        <li key={sku}><strong>{name}</strong>: {formatGiftPrice(amountMinor)}.</li>
      ))}
    </ul>

    <h2>2. Qué compras</h2>
    <p>Beneficios digitales que se activan solo después de que Mercado Pago confirme la captura real del pago y el servidor verifique el importe en soles, la moneda (PEN), el comercio y la orden interna. El impulso multiplica el peso de tu perfil dentro de candidatos compatibles; no compra likes, matches, visitas ni impresiones garantizadas. Las funciones premium de regalos cambian la apariencia o entregan el material, no los mensajes ni los datos.</p>

    <h2>3. Sin renovación automática</h2>
    <p>No guardamos ningún mandato de cobro recurrente. Cada compra es un pago único e independiente.</p>

    <h2>4. Reembolsos</h2>
    <ul>
      <li><strong>Pago duplicado o cargo no reconocido:</strong> revisamos la orden y devolvemos el importe duplicado si corresponde al mismo beneficio.</li>
      <li><strong>Beneficio no entregado por una falla de CitaFuego:</strong> ofrecemos primero la extensión o reentrega equivalente; si no es posible, devolvemos el importe proporcional o total.</li>
      <li><strong>Producto no disponible:</strong> si el pago fue capturado pero el producto quedó deshabilitado antes de entregarse, devolvemos el importe.</li>
      <li><strong>Derecho de consumo:</strong> esta política no elimina los derechos que la ley peruana de protección al consumidor te reconozca.</li>
    </ul>
    <p>Los reembolsos se procesan por el mismo medio de pago cuando sea posible. Los plazos dependen de Mercado Pago y de la entidad emisora.</p>

    <h2>5. Contracargos y disputas</h2>
    <p>Si abres una disputa o contracargo, Mercado Pago puede revertir el pago; en ese caso revocamos el beneficio asociado. Si el beneficio ya se consumió y la disputa no corresponde a un fraude, podemos aportar a Mercado Pago el registro de la orden, la captura y el uso del beneficio.</p>

    <h2>6. Cómo solicitar ayuda</h2>
    <p>Usa <Link href="/contacto">Contacto y soporte</Link> e indica el identificador de orden, la fecha y el medio de pago. Nunca envíes tu contraseña, código de verificación ni datos completos de tarjeta.</p>

    <h2>7. Datos del operador</h2>
    <p className="muted">La razón social, RUC, domicilio y canal formal de reclamaciones deben ser incorporados por el titular antes de habilitar cobros reales. CitaFuego no inventa ni muestra datos fiscales que no hayan sido aportados. Mientras falten, el cobro real permanece bloqueado.</p>
    <p><Link href="/terminos">Términos</Link> · <Link href="/privacidad">Privacidad</Link> · <Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link></p>
  </main>;
}
