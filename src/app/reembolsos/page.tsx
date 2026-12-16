import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Política de pagos y reembolsos',
  description: 'Condiciones de los productos de pago de CitaFuego con Yape/Mercado Pago. Pago único, sin renovación automática.',
  path: '/reembolsos',
});

export default async function RefundsPage() {
  return <main className="legalPage">
    <p className="eyebrow">Pagos · Versión 2026-12-03</p>
    <h1>Política de pagos y reembolsos</h1>
    <p>Estas condiciones se aplican a compras digitales, incluidas las anteriores. Los archivos de acceso gratuito no generan cargos.</p>
    <h2>1. Productos</h2>
    <p>Consulta el formato y la disponibilidad en la <Link href="/shop">tienda</Link>. Antes de autorizar un pago, comprueba el producto, el importe final y la moneda.</p>
    <h2>2. Qué compras</h2>
    <p>El acceso se habilita cuando el servidor verifica el pago con el proveedor. Para consultar el estado de la operación y descargar tu archivo, abre <Link href="/shop/orders">Mis pedidos</Link> en el mismo navegador.</p>
    <h2>3. Sin renovación automática</h2>
    <p>No guardamos ningún mandato de cobro recurrente. Cada compra es un pago único e independiente.</p>

    <h2>4. Reembolsos</h2>
    <ul>
      <li><strong>Pago duplicado o cargo no reconocido:</strong> revisamos la orden y devolvemos el importe duplicado si corresponde al mismo beneficio.</li>
      <li><strong>Beneficio no entregado por una falla de CitaFuego:</strong> ofrecemos primero la extensión o reentrega equivalente; si no es posible, devolvemos el importe proporcional o total.</li>
      <li><strong>Producto no disponible:</strong> si el pago fue capturado pero el producto quedó deshabilitado antes de entregarse, devolvemos el importe.</li>
      <li><strong>Derecho de consumo:</strong> esta política no elimina los derechos que la ley peruana de protección al consumidor te reconozca.</li>
    </ul>
    <p>Los reembolsos se procesan por el mismo medio de pago cuando sea posible. Los plazos dependen del proveedor de pago y de la entidad emisora.</p>

    <h2>5. Contracargos y disputas</h2>
    <p>Si abres una disputa o contracargo, el proveedor de pago puede revertir el pago; en ese caso revocamos el beneficio asociado. Si el beneficio ya se consumió y la disputa no corresponde a un fraude, podemos aportar al proveedor de pago el registro de la orden, la captura y el uso del beneficio.</p>

    <h2>6. Cómo solicitar ayuda</h2>
    <p>Usa <Link href="/contacto">Contacto y soporte</Link> e indica el identificador de orden, la fecha y el medio de pago. Nunca envíes tu contraseña, código de verificación ni datos completos de tarjeta.</p>

    <h2>7. Datos del operador</h2>
    <p>Consulta los <Link href="/contacto">datos publicados del operador</Link> y los canales de atención.</p>
    <p><Link href="/terminos">Términos</Link> · <Link href="/privacidad">Privacidad</Link> · <Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link></p>
  </main>;
}
