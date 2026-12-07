import { z } from 'zod';
import { InteriorIntro } from '@/components/public/interior-intro';
import { SiteText } from '@/components/site-language';
import { SHOP_PRODUCTS } from '@/lib/shop/catalog';
import { editionNumber,parseEditionNumber } from '@/lib/shop/edition-number';
import { createServiceClient } from '@/lib/supabase/service';

export const dynamic='force-dynamic';
export const metadata={title:'Verificar edición digital | CitaFuego',robots:{index:false,follow:false}};
const schema=z.object({sku:z.string(),date:z.string(),state:z.enum(['issued','revoked']),sha256:z.string().nullish()});

const copy={
  intro:{es:'Verifica el número y el estado de una edición emitida por CitaFuego.',en:'Verify the number and status of an edition issued by CitaFuego.',pt:'Confira o número e o estado de uma edição da CitaFuego.',zh:'核验 CitaFuego 发行的数字收藏编号与当前状态。'},
  title:{es:'Verificar edición digital',en:'Verify a digital edition',pt:'Verificar edição digital',zh:'核验数字收藏版'},
  label:{es:'Número de edición',en:'Edition number',pt:'Número da edição',zh:'收藏编号'},
  submit:{es:'Verificar',en:'Verify',pt:'Verificar',zh:'核验'},
};

export default async function EditionVerification({searchParams}: {searchParams:Promise<{n?:string|string[]}>}) {
  const {n}=await searchParams;
  const value=typeof n==='string'?n.slice(0,64):'';
  const parsed=parseEditionNumber(value);
  let edition:z.infer<typeof schema>|null=null;
  let failed=false;
  if(parsed) {
    try {
      const db=createServiceClient();
      const result=await db.rpc('lookup_digital_edition',{p_channel:parsed.channel,p_id:parsed.id});
      if(result.error) throw result.error;
      edition=schema.nullable().parse(result.data);
    } catch {failed=true;}
  }
  return <main className="legalPage compactInterior">
    <InteriorIntro title={copy.title} description={copy.intro} theme="shop" back={{href:'/shop/orders',label:'Mis pedidos'}}/>
    <section className="giftPanel">
      <form method="get" action="/shop/verify" className="astroFields">
        <label><SiteText copy={copy.label}/><input name="n" maxLength={64} required placeholder="CF-S-…" autoComplete="off" spellCheck={false} defaultValue={value}/></label>
        <button className="ctaButton"><SiteText copy={copy.submit}/></button>
      </form>
      {edition&&parsed ? <section className="astroReadingCard">
        <h2>{SHOP_PRODUCTS.find(product=>product.sku===edition.sku)?.name??edition.sku}</h2>
        <p><code>{editionNumber(parsed.channel,parsed.id)}</code></p>
        <p>{edition.state==='issued'?
          <SiteText copy={{es:'Edición emitida y vigente',en:'Issued and active',pt:'Edição emitida e ativa',zh:'已发行，有效'}}/>:
          <SiteText copy={{es:'Edición revocada',en:'Edition revoked',pt:'Edição revogada',zh:'编号已撤销'}}/>} · <time dateTime={edition.date}>{edition.date}</time></p>
        {edition.sha256&&<p style={{overflowWrap:'anywhere'}}>SHA-256 · PDF<br/><code>{edition.sha256}</code></p>}
      </section> : value ? <p role="status">{failed ?
        <SiteText copy={{es:'Verificación temporalmente no disponible.',en:'Verification is temporarily unavailable.',pt:'Verificação temporariamente indisponível.',zh:'暂时无法核验，请稍后再试。'}}/> :
        <SiteText copy={{es:'No encontramos una edición con ese número.',en:'No edition matches that number.',pt:'Nenhuma edição corresponde a esse número.',zh:'未找到此编号的收藏版。'}}/>}</p> : null}
    </section>
  </main>;
}
