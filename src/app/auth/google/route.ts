import { profilesEnabled } from '@/lib/features/profiles';
import { NextResponse,type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getAuthProviderReadiness } from '@/lib/auth/provider-readiness';
import { oauthDestination, oauthErrorDestination } from '@/lib/auth/oauth-redirect';

export async function GET(request:NextRequest){
  const mode=request.nextUrl.searchParams.get('mode')==='register'?'register':'login';
  if (mode==='register' && !profilesEnabled) return NextResponse.redirect(new URL('/registro',request.nextUrl));
  const next=oauthDestination(request.nextUrl.searchParams.get('next'),mode);
  const origin=process.env.NEXT_PUBLIC_APP_URL?.trim()||request.nextUrl.origin;
  const unavailable=()=>NextResponse.redirect(new URL(oauthErrorDestination(mode,'google_unavailable',next),origin));
  const readiness=await getAuthProviderReadiness();
  if(!readiness.google)return unavailable();
  const callback=new URL('/auth/callback',origin);
  callback.searchParams.set('next',next);
  callback.searchParams.set('mode',mode);
  const s=await createClient();
  const{data,error}=await s.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:callback.href},
  });
  if(error||!data.url)return unavailable();
  return NextResponse.redirect(data.url,{headers:{'cache-control':'no-store'}});
}
