import { freeAccess } from '@/lib/features/free-access';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { isPremiumEnabled } from '@/lib/features/premium';

export default function PremiumLayout({children}:{children:ReactNode}){
  if(!freeAccess && !isPremiumEnabled())redirect('/perfil');
  return children;
}
