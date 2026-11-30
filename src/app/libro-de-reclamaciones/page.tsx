import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Libro de Reclamaciones',
  description: 'Información y campos necesarios para presentar una reclamación o queja sobre el servicio CitaFuego.',
  path: '/libro-de-reclamaciones',
});

export default function ComplaintBookPage() {
  return <main className="legalPage">
    <p className="eyebrow">Atención al consumidor · Versión 2026-11-30</p>
    <h1>Libro de Reclamaciones</h1>
    <p>Este espacio está destinado a reclamos y quejas sobre el servicio CitaFuego. Un <strong>reclamo</strong> cuestiona el producto o servicio; una <strong>queja</strong> expresa disconformidad con la atención.</p>

    <div className="commercialNotice warn">
      <strong>Datos del proveedor pendientes de activación</strong>
      <span>La razón social, RUC, domicilio, teléfono y correo formal de atención deben ser proporcionados por el titular del negocio. CitaFuego no inventa esos datos. Mientras falten, no se habilita el cobro real y este libro no puede sustituir al Libro de Reclamaciones físico o electrónico exigible.</span>
    </div>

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
    <p>Mientras se completa la identificación legal del operador, usa el canal de <Link href="/contacto">Contacto y soporte</Link> y marca el asunto como “Reclamación”. Conserva el identificador de tu solicitud. No envíes contraseñas, códigos de verificación, datos completos de tarjeta ni contenido íntimo.</p>

    <h2>Plazo de respuesta</h2>
    <p>El proveedor debe informar el plazo aplicable conforme a la normativa de protección al consumidor. CitaFuego registrará la fecha de recepción y responderá por el mismo canal. La ausencia de una respuesta dentro del plazo legal puede habilitar los recursos que correspondan ante la autoridad de consumo.</p>

    <h2>Derechos que no se limitan</h2>
    <p>Nada en esta página limita tu derecho a acudir a INDECOPI u otra autoridad competente, ni a solicitar la protección de tus datos personales ante la Autoridad Nacional de Protección de Datos Personales.</p>
    <p><Link href="/reembolsos">Pagos y reembolsos</Link> · <Link href="/terminos">Términos</Link> · <Link href="/privacidad">Privacidad</Link></p>
  </main>;
}
