import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Política de cookies',
  description: 'Qué cookies y almacenamiento local usa CitaFuego para autenticación, seguridad y preferencias, y cómo puedes controlarlos.',
  path: '/cookies',
});

export default function CookiesPage() {
  return <main className="legalPage">
    <p className="eyebrow">Privacidad · Versión 2026-11-30</p>
    <h1>Política de cookies</h1>
    <p>CitaFuego usa cookies y almacenamiento local estrictamente necesarios para mantener tu sesión, proteger la cuenta y recordar preferencias básicas. No usamos cookies de publicidad comportamental ni vendemos audiencias.</p>

    <h2>Cookies necesarias</h2>
    <ul>
      <li><strong>Supabase Auth:</strong> mantiene la sesión iniciada y permite cerrar sesión correctamente.</li>
      <li><strong>cf_ref:</strong> cookie HttpOnly de 30 días que recuerda el código de invitación para atribuir una recompensa válida. No se usa para publicidad.</li>
      <li><strong>Preferencias de interfaz:</strong> tema y disposición de módulos del perfil, guardados en el navegador o en tu cuenta.</li>
    </ul>

    <h2>Almacenamiento local</h2>
    <p>Usamos claves de sesión para evitar contar dos veces la misma impresión, recordar el identificador de una compra en curso y conservar preferencias de la interfaz. No almacenamos contenido de chats privados en el servidor de CitaFuego para marketing.</p>

    <h2>Medición opcional</h2>
    <p>Si aceptas la medición, contabilizamos vistas de páginas públicas, vistas de productos y clics de anuncios en el panel. Los recuentos agregados usan la ruta pública y el día, sin guardar parámetros de enlaces, identidades de visitantes ni contenido privado. Google Analytics 4 se activa con la misma preferencia cuando está disponible.</p>
    <h2>Cómo controlarlas</h2>
    <p>Puedes borrar cookies y almacenamiento local desde la configuración de tu navegador. Si borras la cookie de sesión, tendrás que iniciar sesión de nuevo. Si bloqueas todas las cookies, algunas funciones de cuenta y pago no funcionarán.</p>
    <p>Para solicitar acceso, corrección o eliminación de datos, consulta la <Link href="/privacidad">Política de privacidad</Link> y el canal de <Link href="/contacto">Contacto y soporte</Link>.</p>
  </main>;
}
