import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/admin/auth';
import { sendEmail, mailConfigured } from '@/lib/mail/send';
import { privateMetadata } from '@/lib/seo';

export const dynamic='force-dynamic';
export const metadata: Metadata={...privateMetadata,title:'Mensajes de contacto — Administración'};

type Message={id:string;name:string|null;email:string|null;subject:string|null;body:string|null;status:string;created_at:string;home_idea?:boolean;home_idea_public?:boolean};

export default async function GiftsMessagesAdmin(){
  const auth=await requireAdmin(['super_admin','support']);
  if(!auth)return null;
  const supabase=await createClient();
  const {data}=await supabase.rpc('admin_list_contact_messages',{p_limit:200});
  const messages=((data as {messages?:Message[]}|null)?.messages??[]) as Message[];

  async function reply(formData:FormData){
    'use server';
    const auth2=await requireAdmin(['super_admin','support']);
    if(!auth2)throw new Error('forbidden');
    const to=String(formData.get('to')??'').trim();
    const subject=String(formData.get('subject')??'').trim();
    const text=String(formData.get('text')??'').trim();
    if(!to||!subject||!text)throw new Error('missing_fields');
    if(!mailConfigured())throw new Error('email_not_configured');
    await sendEmail({to,subject,text});
    const sb=await createClient();
    await sb.rpc('admin_mark_contact_replied',{p_id:String(formData.get('id')??'')});
    revalidatePath('/admin/gifts/messages');
  }

  async function publishIdea(formData:FormData){
    'use server';
    const auth2=await requireAdmin(['super_admin','support']);
    if(!auth2)throw new Error('forbidden');
    const sb=await createClient();
    const {data,error}=await sb.rpc('admin_publish_home_idea',{
      p_id:String(formData.get('id')??''),p_visible:formData.get('visible')==='true',
    });
    if(error||data!==true)throw new Error('idea_review_failed');
    revalidatePath('/admin/gifts/messages');
  }

  return <main className="adminPage">
    <div className="pageHeader"><p className="eyebrow">Administración</p><h1>Mensajes de contacto</h1></div>
    {!mailConfigured()?<div className="adminNotice danger">El envío de correo no está configurado (falta RESEND_API_KEY en Vercel). Los mensajes se reciben, pero no se puede responder por correo.</div>:null}
    {!messages.length?<p className="adminEmpty">No hay mensajes.</p>:(
      <div className="adminTableWrap"><table className="adminTable">
        <thead><tr><th>Fecha</th><th>De</th><th>Asunto</th><th>Mensaje</th><th>Estado</th><th>Responder</th></tr></thead>
        <tbody>{messages.map(m=><tr key={m.id}>
          <td>{new Date(m.created_at).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td>
          <td>{m.name??'—'}<br/><small className="adminCode">{m.email??''}</small></td>
          <td>{m.subject??'—'}</td>
          <td>{m.body && m.body.length > 160 ? <details>
            <summary>{m.body.slice(0, 160)}…</summary>
            <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.body}</p>
          </details> : m.body}</td>
          <td><span className="adminBadge">{m.home_idea ? m.home_idea_public ? 'Publicada' : 'Pendiente de revisión' : m.status}</span></td>
          <td>{m.home_idea?<form action={publishIdea}>
            <input type="hidden" name="id" value={m.id}/>
            <input type="hidden" name="visible" value={String(!m.home_idea_public)}/>
            <button className="adminButton">{m.home_idea_public?'Quitar del tablón':'Publicar idea'}</button>
          </form>:m.email?<details><summary className="adminButton">Responder</summary>
            <form action={reply} className="adminPanel">
              <input type="hidden" name="id" value={m.id}/>
              <input type="hidden" name="to" value={m.email}/>
              <div className="adminField"><label>Asunto</label><input name="subject" defaultValue={`Re: ${m.subject??'tu mensaje'}`}/></div>
              <div className="adminField"><label>Respuesta</label><textarea name="text" rows={4}/></div>
              <button className="ctaButton">Enviar respuesta</button>
            </form>
          </details>:<span className="adminHint">sin email</span>}</td>
        </tr>)}</tbody>
      </table></div>
    )}
  </main>;
}
