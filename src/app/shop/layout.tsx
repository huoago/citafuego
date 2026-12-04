import { ShopCartProvider } from '@/lib/shop/cart';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <ShopCartProvider>{children}</ShopCartProvider>;
}
