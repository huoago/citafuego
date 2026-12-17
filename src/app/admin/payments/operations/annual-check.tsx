import {getDigitalPrices} from '@/lib/shop/prices-server';
import {minimumDigitalPrice} from '@/lib/shop/prices';
import {formatPEN} from '@/lib/shop/catalog';
import {operatorCheck} from '@/lib/shop/operator-check';
import {complaintsUrl} from '@/lib/shop/complaints';
import {accepted,matchesAcceptance} from '@/lib/shop/release';
import {shopFreeAccess} from '@/lib/features/free-access';

export async function AnnualCheck({profile,live,listed}:{profile:unknown;live:boolean;listed:boolean}){
  const sku='ASTRO_YEAR_REPORT';
  const price=(await getDigitalPrices())[sku];
  const amount=price?.amountMinor;
  const min=Number(process.env.CITAFUEGO_SHOP_MINIMUM_PEN_MINOR);
  const op=operatorCheck(profile);
  const checks:[string,boolean][]=[
    ['Datos publicados del vendedor',op.published],
    ['Dígito verificador del RUC',op.checksum],
    ['Correo de soporte',op.support],
    ['Correo de reclamaciones',op.claims],
    ['Correo de privacidad',op.privacy],
    ['Enlace configurado al libro de reclamaciones',Boolean(complaintsUrl())],
    ['Configuración de Yape en producción',live],
    ['Precio activo y mínimo del canal configurado',Boolean(price?.active && Number.isSafeInteger(min) && min>0 && amount>=Math.max(min,minimumDigitalPrice))],
    ['Revisión registrada para este importe, derechos, liquidación, descarga y devolución',accepted.some(r=>matchesAcceptance(r,'yape',sku,amount))],
  ];
  return <section className="adminPanel">
    <h3>Informe anual · Yape · {amount>0?formatPEN(amount):'Precio sin verificar'}</h3>
    <p>{!shopFreeAccess && live && listed?'Incluido en la configuración de cobro':'Cobro cerrado para este producto'}</p>
    <p>Estos controles no confirman el estado ante SUNAT ni la habilitación del comercio. No realizan cargos ni reembolsos.</p>
    <div className="adminTableWrap"><table className="adminTable">
      <thead><tr><th>Control</th><th>Resultado</th></tr></thead>
      <tbody>{checks.map(([label,ok])=><tr key={label}><th scope="row">{label}</th><td>{ok?'Presente':'Pendiente de verificar'}</td></tr>)}</tbody>
    </table></div>
  </section>;
}
