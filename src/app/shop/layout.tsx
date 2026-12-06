import { ShopNav } from '@/components/shop/shop-nav';
import { ShopCartProvider } from '@/lib/shop/cart';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopCartProvider><ShopNav/>{children}</ShopCartProvider>;
}
