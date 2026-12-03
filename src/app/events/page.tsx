import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata, absoluteUrl } from '@/lib/seo';
import { createClient } from '@/lib/supabase/server';

export const dynamic='force-dynamic';
export const metadata: Metadata = {
  ...publicMetadata({
    title: 'Eventos y fechas especiales | CitaFuego Gifts',
    description: 'Calendario de fechas especiales para crear regalos digitales: Navidad, Año Nuevo, cumpleaños, San Valentín y más. Activa tu campaña de regalos con anticipación.',
    path: '/events',
  }),
  alternates: {
    languages: {
      en: '/en/events',
      pt: '/pt/events',
      'x-default': '/events',
    },
  },
};

type Holiday={slug:string;name:Record<string,string>;country:string;dateOn:string;dateType:string;category:string};

export default async function EventsPage(){
  const supabase=await createClient();
  const {data}=await supabase.rpc('gift_list_holidays',{p_country:null,p_limit:60});
  const holidays=((data as {holidays?:Holiday[]}|null)?.holidays??[]) as Holiday[];
  const upcoming=holidays.filter(h=>new Date(h.dateOn)<=new Date('2027-03-01')).slice(0,12);
  const breadcrumb={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'CitaFuego','item':absoluteUrl('/')},{'@type':'ListItem','position':2,'name':'Eventos','item':absoluteUrl('/events')}]};
  const countryLabel=(c:string)=>c==='PE'?'🇵🇪 Perú':c==='US'?'🇺🇸 EE.UU.':c==='MX'?'🇲🇽 México':c==='ES'?'🇪🇸 España':c==='BR'?'🇧🇷 Brasil':c==='CO'?'🇨🇴 Colombia':c==='AR'?'🇦🇷 Argentina':c==='CL'?'🇨🇱 Chile':c==='FR'?'🇫🇷 Francia':c==='DE'?'🇩🇪 Alemania':c==='GB'?'🇬🇧 Reino Unido':c==='CN'?'🇨🇳 China':c==='JP'?'🇯🇵 Japón':c==='KR'?'🇰🇷 Corea':c;
  return <main className="legalPage">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb)}} />
    <p className="eyebrow">CitaFuego Gifts · Eventos</p>
    <h1>Fechas especiales para regalar</h1>
    <p>Los regalos digitales funcionan mejor cuando se preparan con anticipación: tus amigos necesitan tiempo para dejar sus mensajes secretos. Usa este calendario para planificar la próxima sorpresa.</p>
    {upcoming.length>0?<>
      <h2>Próximas fechas (14 países · verificado el 2026-12-03)</h2>
      <div className="giftTemplateGrid">
        {upcoming.map(h=><div key={h.slug} className="giftTemplateCard">
          <strong>{h.name.es??h.name.en}</strong>
          <small>{countryLabel(h.country)} · {new Date(h.dateOn).toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'})}</small>
          <span className="giftTemplateMeta">{h.dateType==='fixed'?'Fecha fija':'Fecha móvil'} · {h.category==='legal'?'festivo':h.category==='commercial'?'comercial':'cultural'}</span>
        </div>)}
      </div>
    </>:null}
    <h2>Productos por temporada</h2>
    <div className="giftTemplateGrid">
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=advent_christmas_24"><span className="giftTemplateEmoji">🎄</span><strong>Navidad · Calendario de Adviento</strong><small>24 días de mensajes secretos hasta el 25 de diciembre. Recomendado: crearlo antes del 1 de diciembre.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=new_year_wish_wall"><span className="giftTemplateEmoji">🎆</span><strong>Año Nuevo · Muro de deseos</strong><small>Todos dejan su deseo y se revelan juntos al empezar el año.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=birthday_surprise_box"><span className="giftTemplateEmoji">🎂</span><strong>Cumpleaños · Caja sorpresa</strong><small>Disponible todo el año: la caja se abre el gran día.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=valentine_box"><span className="giftTemplateEmoji">💌</span><strong>San Valentín · 14 de febrero</strong><small>Mensajes de amor y amistad para el día de los enamorados.</small></Link>
      <Link className="giftTemplateCard" href="/gifts/crear?tpl=time_capsule_2027"><span className="giftTemplateEmoji">🌌</span><strong>Cápsula del tiempo</strong><small>Sella mensajes hoy y ábrelos en una fecha futura.</small></Link>
      <Link className="giftTemplateCard" href="/events/peru"><span className="giftTemplateEmoji">🇵🇪</span><strong>Fiestas Patrias (Perú)</strong><small>Muro de saludos patrios para julio.</small></Link>
    </div>
    <h2>Planificación recomendada</h2>
    <p>Invita con 60 días de anticipación para eventos grandes (Navidad, Año Nuevo, San Valentín), 30 días para cumpleaños y 7–14 días para cajas sorpresa espontáneas. Los mensajes se pueden dejar en cualquier momento antes de la fecha de apertura.</p>
    <p><Link href="/gifts">Centro de regalos</Link> · <Link href="/gifts/crear">Crear sorpresa</Link></p>
  </main>;
}
