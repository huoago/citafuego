import 'server-only';
import { getCheckoutProOffer } from '@/lib/mercado-pago/checkout-pro';
import { shopPaypalQuote } from '@/lib/paypal/shop';
import { getShopCheckoutConfiguration } from './sales';

export async function shopPaymentOptions(skus: string[], total: number) {
  if (!skus.length || total <= 0) return { mercadoPago: false, paypal: null, yape: false };
  const [mercadoPago, paypal, yape] = await Promise.all([
    getCheckoutProOffer(skus, total).catch(() => null),
    shopPaypalQuote(skus).catch(() => null),
    getShopCheckoutConfiguration().catch(() => null),
  ]);
  return {
    mercadoPago: Boolean(mercadoPago),
    paypal,
    yape: Boolean(yape && total >= yape.minimumMinor && skus.every(sku => yape.saleSkus.has(sku))),
  };
}

export const noShopPaymentsCopy = {
  es: 'El pago en línea está temporalmente cerrado para esta selección.',
  en: 'Online payment is temporarily unavailable for this selection.',
  pt: 'O pagamento on-line está temporariamente indisponível para esta seleção.',
  zh: '此项选择暂未开放在线支付。',
};
