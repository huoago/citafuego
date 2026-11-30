import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Contacto y soporte',
  description: 'Canales de CitaFuego para soporte de cuenta, seguridad, privacidad, pagos y reclamaciones.',
  path: '/contacto',
});

export default function ContactPage() {
  return <main className="legalPage">
    <p className="eyebrow">CitaFuego · Soporte</p>
    <h1>Contacto y soporte</h1>
    <p>Usa el canal adecuado para que tu caso llegue al equipo correcto. No compartas contraseñas, códigos de verificación, datos completos de tarjeta ni contenido íntimo.</p>

    <h2>Seguridad y abuso</h2>
    <p>Dentro de la plataforma, usa <strong>Reportar</strong> o <strong>Bloquear</strong> desde el perfil o el chat. Para riesgo inmediato, contacta a los servicios de emergencia de tu país. Para situaciones que no están dentro de la app, consulta el <Link href="/safety">Centro de seguridad</Link>.</p>

    <h2>Cuenta, acceso y privacidad</h2>
    <p>Consulta <Link href="/help">Ayuda</Link> y la <Link href="/privacidad">Política de privacidad</Link>. Las solicitudes de acceso, corrección o eliminación se atienden por el canal de privacidad que el operador habilite; no prometemos una dirección de correo que aún no exista.</p>

    <h2>Pagos, reembolsos y reclamaciones</h2>
    <p>Revisa <Link href="/reembolsos">Pagos y reembolsos</Link>. Incluye el identificador de orden, la fecha y el importe. Para una reclamación formal, revisa el <Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link>.</p>

    <h2>Datos del operador</h2>
    <p className="commercialNotice warn">La razón social, RUC, domicilio, correo y teléfono de atención deben ser aportados por el titular antes de habilitar cobros reales. Este sitio no inventa datos de contacto legal. Mientras falten, el pago permanece deshabilitado y las reclamaciones formales deben presentarse por el canal que el titular defina.</p>
    <p><Link href="/terminos">Términos</Link> · <Link href="/cookies">Cookies</Link> · <Link href="/privacidad">Privacidad</Link></p>
  </main>;
}
