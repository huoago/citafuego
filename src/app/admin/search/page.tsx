import Link from 'next/link';
import { requireAdmin } from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';

export default async function SearchAdmin() {
  const auth = await requireAdmin(['super_admin', 'seo', 'analyst', 'growth']);
  if (!auth) return null;
  const gscApi = Boolean(process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL && process.env.GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY && process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL);
  const ga4Api = Boolean(process.env.GOOGLE_ANALYTICS_CLIENT_EMAIL && process.env.GOOGLE_ANALYTICS_PRIVATE_KEY && process.env.GA4_PROPERTY_ID);
  const verificationMeta = Boolean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION);
  const gaMeasurement = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);

  return <section>
    <div className="adminSectionHeader"><div><p className="eyebrow">Crecimiento · Google</p><h2>Buscar y medir</h2><p className="muted">Estado real de Search Console, sitemap, robots y GA4. Este panel no muestra posiciones, clics ni ingresos inventados.</p></div><div className="adminInlineActions"><Link className="ghostButton" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Abrir Search Console</Link><Link className="ghostButton" href="/sitemap.xml" target="_blank">Ver sitemap</Link></div></div>

    <div className="adminMetricGrid">
      <article><small>Search Console API</small><strong>{gscApi ? 'Listo' : 'No conectado'}</strong></article>
      <article><small>GA4 Data API</small><strong>{ga4Api ? 'Listo' : 'No conectado'}</strong></article>
      <article><small>Meta verificación</small><strong>{verificationMeta ? 'Presente' : 'Pendiente'}</strong></article>
      <article><small>GA4 medición</small><strong>{gaMeasurement ? 'Presente' : 'Pendiente'}</strong></article>
    </div>

    <div className="adminNotice warn"><strong>Sin datos de Google todavía.</strong><span>No hay credenciales de Search Console ni GA4 en este entorno. Hasta conectar una cuenta de servicio y verificar la propiedad, este panel no puede mostrar impresiones, clics, CTR, posición media ni conversiones orgánicas. No se rellenan con estimaciones.</span></div>

    <div className="adminPanel"><h3>Comprobaciones públicas ejecutables ahora</h3><div className="adminSignalList"><span>Sitemap <b><Link href="/sitemap.xml">/sitemap.xml</Link></b></span><span>Robots <b><Link href="/robots.txt">/robots.txt</Link></b></span><span>Canonical <b>apex https://citafuego.com</b></span><span>Privadas <b>/me, /invitar, /admin, /api, /perfil, /chats</b></span><span>Idioma <b>es-PE</b></span></div></div>

    <div className="adminPanel"><h3>Pasos de activación</h3><ol>
      <li>Verificar la propiedad de dominio <code>citafuego.com</code> en Search Console con el TXT DNS que Google genere. No se debe cambiar el registro A/CNAME actual.</li>
      <li>Configurar una cuenta de servicio con acceso de lectura a Search Console y guardar <code>GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL</code>, <code>GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY</code> y <code>GOOGLE_SEARCH_CONSOLE_SITE_URL</code>.</li>
      <li>Enviar <code>https://citafuego.com/sitemap.xml</code> y comprobar el estado de lectura.</li>
      <li>Configurar GA4 con el flujo web y guardar <code>NEXT_PUBLIC_GA_MEASUREMENT_ID</code> y las credenciales de Data API.</li>
      <li>Ejecutar la tarea semanal de SEO y revisar las consultas con datos reales; una consulta sin impresiones se muestra como sin datos.</li>
    </ol><p className="muted">La verificación de dominio, el envío del sitemap y la autorización de la cuenta de servicio requieren la cuenta de Google del propietario. No se simulan.</p></div>

    <div className="adminTableWrap"><h3>Rutas públicas prioritarias</h3><table className="adminTable"><thead><tr><th>URL</th><th>Tipo</th><th>Indexable</th><th>Notas</th></tr></thead><tbody>
      <tr><td>/</td><td>Home</td><td>Sí</td><td>H1 de citas en Perú y Lima; tarjetas de ejemplo etiquetadas.</td></tr>
      <tr><td>/peru</td><td>País</td><td>Sí</td><td>Contenido propio; enlaza a Lima, Callao y distritos.</td></tr>
      <tr><td>/lima</td><td>Ciudad</td><td>Sí</td><td>Distritos y seguridad.</td></tr>
      <tr><td>/callao</td><td>Provincia</td><td>Sí</td><td>Contenido propio de Callao.</td></tr>
      <tr><td>/boost</td><td>Producto</td><td>Sí</td><td>Precio fijo, sin renovación automática, sin promesas de matches.</td></tr>
      <tr><td>/invite</td><td>Crecimiento</td><td>Sí</td><td>Recompensa de 3 días y reglas.</td></tr>
      <tr><td>/me/boost</td><td>Privada</td><td>No</td><td>Noindex y autenticación.</td></tr>
    </tbody></table></div>
  </section>;
}
