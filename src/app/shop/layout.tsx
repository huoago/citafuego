import { shopFreeAccess as freeAccess } from '@/lib/features/free-access';
import { getDigitalPrices } from '@/lib/shop/prices-server';
import { ShopNav } from '@/components/shop/shop-nav';
import { ShopCartProvider } from '@/lib/shop/cart';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const prices=freeAccess ? {} : await getDigitalPrices();
  return <ShopCartProvider prices={prices}><ShopNav/>{children}</ShopCartProvider>;
}
