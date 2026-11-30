import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Política de pagos y reembolsos',
  description: 'Condiciones del Impulso de perfil de CitaFuego: US$1.99, pago único, 168 horas, sin renovación automática y cómo solicitar un reembolso.',
  path: '/reembolsos',
});

export default function RefundsPage() {
  return <main className="legalPage">
    <p className="eyebrow">Pagos · Versión 2026-11-30</p>
    <h1>Política de pagos y reembolsos</h1>
    <p>Esta política aplica al producto <strong>Impulso de perfil – 7 días</strong> (BOOST_7D), vendido por CitaFuego a través de PayPal por <strong>US$1.99</strong>. No es una suscripción y no se renueva automáticamente.</p>

    <h2>1. Qué compras</h2>
    <p>Un beneficio digital de 168 horas que aumenta el peso de tu perfil dentro de candidatos que ya cumplen preferencias recíprocas. No compra likes, matches, mensajes, visitas ni una cantidad garantizada de impresiones. Las condiciones completas se muestran antes del pago en <Link href="/boost">/boost</Link>.</p>

    <h2>2. Cuándo se activa</h2>
    <p>Solo después de que PayPal confirme la captura real del pago y el servidor verifique el importe (US$1.99), la moneda (USD) y la orden interna. Un redirect del navegador, una captura de pantalla o un mensaje del cliente no activan el beneficio.</p>

    <h2>3. Sin renovación automática</h2>
    <p>No guardamos un mandato de cobro recurrente para este producto. Si PayPal muestra un cobro recurrente, no corresponde a este producto y debes detener el pago y contactar a soporte antes de autorizarlo.</p>

    <h2>4. Reembolsos</h2>
    <ul>
      <li><strong>Pago duplicado o cargo no reconocido:</strong> revisamos la orden y, si el segundo cobro corresponde al mismo beneficio, devolvemos el importe duplicado.</li>
      <li><strong>Beneficio no entregado por una falla de CitaFuego:</strong> ofrecemos primero la extensión equivalente del tiempo no entregado. Si no es posible, devolvemos el importe proporcional o total conforme corresponda.</li>
      <li><strong>Producto no disponible:</strong> si el pago fue capturado pero el producto quedó deshabilitado antes de empezar, devolvemos el importe.</li>
      <li><strong>Derecho de consumo:</strong> esta política no elimina los derechos que la ley peruana de protección al consumidor te reconozca.</li>
    </ul>
    <p>Los reembolsos se procesan por el mismo medio de pago cuando sea posible. Los plazos bancarios dependen de PayPal y de la entidad emisora.</p>

    <h2>5. Contracargos y disputas</h2>
    <p>Si abres una disputa o contracargo, PayPal puede revertir el pago. En ese caso revocamos el impulso asociado. Si el beneficio ya se consumió total o parcialmente y la disputa no corresponde a un fraude, podemos aportar a PayPal el registro de la orden, la captura y el uso del beneficio.</p>

    <h2>6. Cómo solicitar ayuda</h2>
    <p>Usa <Link href="/contacto">Contacto y soporte</Link> e indica el identificador de orden (empieza con el UUID interno de CitaFuego), la fecha y el correo o cuenta de PayPal. Nunca envíes tu contraseña, código de verificación ni datos completos de tarjeta.</p>

    <h2>7. Datos del operador</h2>
    <p className="muted">La razón social, RUC, domicilio y canal formal de reclamaciones deben ser incorporados por el titular antes de habilitar cobros reales. CitaFuego no inventa ni muestra datos fiscales que no hayan sido aportados. Mientras falten, el cobro real permanece bloqueado.</p>
    <p><Link href="/terminos">Términos</Link> · <Link href="/privacidad">Privacidad</Link> · <Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link></p>
  </main>;
}
