import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';
import { mailboxConfig } from '@/lib/gifts/resend-mailbox';
import { ContactFeedbackForm } from '@/components/contact-feedback-form';
import { InteriorIntro } from '@/components/public/interior-intro';

export const dynamic='force-dynamic';
export const metadata: Metadata = publicMetadata({
  title: 'Contacto y soporte',
  description: 'Canales de CitaFuego para soporte de cuenta, seguridad, privacidad, pagos y reclamaciones.',
  path: '/contacto',
});

type OperatorInfo={published?:boolean;legalName?:string|null;ruc?:string|null;address?:string|null;city?:string|null;country?:string|null;supportEmail?:string|null;supportPhone?:string|null;businessHours?:string|null;privacyEmail?:string|null;claimsEmail?:string|null};

export default async function ContactPage() {
  const supabase=await createClient();
  const {data}=await supabase.rpc('get_public_operator_profile');
  const op=(data??null) as OperatorInfo|null;
  const published=op?.published===true;
  const mailbox=mailboxConfig()?.mailbox;
  const publicMailbox=mailbox && /^(contacto|contact|soporte|support|hola|hello)@/i.test(mailbox) ? mailbox : undefined;
  return <main className="legalPage publicShowcase">
    <InteriorIntro theme="studio" title="Contacto y soporte" description="Envíanos un mensaje o consulta el canal que corresponda a tu caso."/>
    <p>Usa el canal adecuado para que tu caso llegue al equipo correcto. No compartas contraseñas, códigos de verificación, datos completos de tarjeta ni contenido íntimo.</p>
    {publicMailbox && <p>Correo de CitaFuego: <a href={`mailto:${publicMailbox}`}>{publicMailbox}</a></p>}
    <ContactFeedbackForm/>

    <h2>Seguridad y abuso</h2>
    <p>Dentro de la plataforma, usa <strong>Reportar</strong> o <strong>Bloquear</strong> desde el perfil o el chat. Para riesgo inmediato, contacta a los servicios de emergencia de tu país. Para situaciones que no están dentro de la app, consulta el <Link href="/safety">Centro de seguridad</Link>.</p>

    <h2>Cuenta, acceso y privacidad</h2>
    <p>Consulta <Link href="/help">Ayuda</Link> y la <Link href="/privacidad">Política de privacidad</Link>. Las solicitudes de acceso, corrección o eliminación se atienden por el canal de privacidad habilitado más abajo.</p>

    <h2>Pagos, reembolsos y reclamaciones</h2>
    <p>Revisa <Link href="/reembolsos">Pagos y reembolsos</Link>. Incluye el identificador de orden, la fecha y el importe. Para una reclamación formal, revisa el <Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link>.</p>

    <h2>Datos del operador</h2>
    {published?<div className="operatorCard">
      <p><strong>{op?.legalName}</strong>{op?.ruc?<> · {op.country === 'PE' ? 'RUC' : 'Identificación fiscal'} {op.ruc}</>:null}</p>
      {op?.address?<p>{op.address}{op?.city?`, ${op.city}`:''}{op?.country?` · ${op.country}`:''}</p>:null}
      {op?.supportEmail?<p>Soporte: <a href={`mailto:${op.supportEmail}`}>{op.supportEmail}</a>{op.businessHours?` · ${op.businessHours}`:''}</p>:null}
      {op?.supportPhone?<p>Teléfono: {op.supportPhone}</p>:null}
      {op?.privacyEmail?<p>Privacidad: <a href={`mailto:${op.privacyEmail}`}>{op.privacyEmail}</a></p>:null}
      {op?.claimsEmail?<p>Reclamaciones: <a href={`mailto:${op.claimsEmail}`}>{op.claimsEmail}</a></p>:null}
    </div>:<p className="commercialNotice warn">La razón social, RUC, domicilio, correo y teléfono de atención deben ser aportados por el titular antes de habilitar cobros reales. Este sitio no inventa datos de contacto legal. Mientras falten, el pago permanece deshabilitado y las reclamaciones formales deben presentarse por el canal que el titular defina.</p>}
    <p><Link href="/terminos">Términos</Link> · <Link href="/cookies">Cookies</Link> · <Link href="/privacidad">Privacidad</Link></p>
  </main>;
}
