import { complaintsUrl } from '@/lib/shop/complaints';
export const dynamic='force-dynamic';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Libro de Reclamaciones',
  description: 'Información y campos necesarios para presentar una reclamación o queja sobre el servicio CitaFuego.',
  path: '/libro-de-reclamaciones',
});

export default function ComplaintBookPage() {
  const book=complaintsUrl();
  return <main className="legalPage">
    <p className="eyebrow">Atención al consumidor · Versión 2026-11-30</p>
    <h1>Libro de Reclamaciones</h1>
    <p>Este espacio está destinado a reclamos y quejas sobre el servicio CitaFuego. Un <strong>reclamo</strong> cuestiona el producto o servicio; una <strong>queja</strong> expresa disconformidad con la atención.</p>

    <p><Link href="/contacto">Datos del proveedor y canales de atención</Link></p>
    {book ? <a className="ctaButton" href={book} rel="noreferrer">Registrar un reclamo o una queja</a> :
      <p role="status">El libro electrónico aún no está habilitado. El formulario de soporte no lo sustituye.</p>}

    <h2>Datos que debe incluir tu reclamación</h2>
    <ul>
      <li>Nombre completo y documento de identidad.</li>
      <li>Domicilio, teléfono y correo de contacto.</li>
      <li>Si actúas en representación de otra persona, documento que acredite la representación.</li>
      <li>Descripción clara del bien o servicio y del problema.</li>
      <li>Pedido concreto (por ejemplo, revisión, extensión o reembolso).</li>
      <li>Número de orden de pago o identificador de cuenta, si corresponde.</li>
    </ul>

    <h2>Cómo presentarla</h2>
    <p>Guarda una copia de tu hoja de reclamación. Para solicitar ayuda usa <Link href="/contacto">Contacto y soporte</Link>. No envíes documentos de identidad, contraseñas, datos de tarjeta ni información privada por el formulario de soporte.</p>

    <h2>Plazo de respuesta</h2>
    <p>En Perú, el plazo para responder a tu queja o reclamo es de 15 días hábiles improrrogables. <a href="https://consumidor.gob.pe/libro-de-reclamaciones">Consulta la orientación del Indecopi</a>.</p>

    <h2>Derechos que no se limitan</h2>
    <p>Nada en esta página limita tu derecho a acudir a INDECOPI u otra autoridad competente, ni a solicitar la protección de tus datos personales ante la Autoridad Nacional de Protección de Datos Personales.</p>
    <p><Link href="/reembolsos">Pagos y reembolsos</Link> · <Link href="/terminos">Términos</Link> · <Link href="/privacidad">Privacidad</Link></p>
  </main>;
}
