import Image from 'next/image';import Link from 'next/link';import { notFound,redirect } from 'next/navigation';import { z } from 'zod';import { getSocialList,getSocialProfile } from '@/lib/social/server';import { resolveProfileHandle } from '@/lib/showcase/server';import { getAuthenticatedUserId } from '@/lib/auth/server';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';
import { AgeDeclarationCard } from '@/components/showcase/age-declaration-card';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{handle:string;list:string}>}){
  const{handle,list}=await params;
  if(!['seguidores','seguidos'].includes(list))notFound();
  const me=await getAuthenticatedUserId();if(!me)redirect('/iniciar-sesion');
  if(!(await hasAgeDeclaration()))return <main className="directoryPage"><AgeDeclarationCard returnPath={`/perfil/${encodeURIComponent(handle)}/${list}`}/></main>;
  let targetId=handle;
  if(!z.string().uuid().safeParse(handle).success){targetId=(await resolveProfileHandle(handle))??'';}
  if(!z.string().uuid().safeParse(targetId).success)notFound();
  const mode=list==='seguidores'?'followers':'following';
  const[bundle,rows]=await Promise.all([getSocialProfile(targetId),getSocialList(targetId,mode)]);
  if(!bundle)notFound();
  return <section><div className="pageHeader"><p className="eyebrow">{bundle.profile.displayName}</p><h1>{list==='seguidores'?'Seguidores':'Siguiendo'}</h1></div><div className="socialList">{rows.map(r=><Link href={`/perfil/${r.userId}`} key={r.userId}>{r.photoUrl?<span><Image src={r.photoUrl} alt={r.displayName} fill sizes="52px" unoptimized/></span>:<span className="avatarPlaceholder small">{r.displayName.slice(0,1)}</span>}<div><strong>{r.displayName} {r.verified?'✓':''}</strong><small>@{r.handle}{r.isMatch?' · Match':''}</small></div></Link>)}</div></section>;
}
