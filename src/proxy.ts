import { pausedModule, pausedApi } from '@/lib/features/paused';
import { isProfileApi, isProfilePage, profilesEnabled } from '@/lib/features/profiles';
import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';

const REFERRAL_COOKIE='cf_ref';
const REFERRAL_CODE=/^[A-Z0-9]{10}$/;

function setReferralCookie(response:NextResponse,code:string){
  response.cookies.set(REFERRAL_COOKIE,code,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:60*60*24*30});
}

export async function proxy(request:NextRequest){
  const host=request.headers.get('host')?.split(':')[0]?.toLowerCase();
  if(host==='www.citafuego.com'){
    const url=request.nextUrl.clone();
    url.protocol='https:';
    url.hostname='citafuego.com';
    url.port='';
    return NextResponse.redirect(url,308);
  }

  const path=request.nextUrl.pathname;
  if (pausedApi(path, request.method)) {
    return NextResponse.json({error:'module_paused'},{status:403,headers:{'Cache-Control':'no-store'}});
  }
  if (pausedModule(path)) {
    const target = request.nextUrl.clone();
    target.pathname = '/proximamente';
    target.search = '';
    return NextResponse.rewrite(target,{headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
  }
  if (!profilesEnabled) {
    if (isProfileApi(path)) {
      return NextResponse.json({error:'profiles_disabled'},{status:403,headers:{'Cache-Control':'no-store'}});
    }
    if (isProfilePage(path)) {
      const destination=request.nextUrl.clone();
      destination.pathname='/proximamente';
      destination.search='';
      return NextResponse.rewrite(destination,{headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'}});
    }
  }

  // This tool is stateless and never reads or refreshes an account session.
  if (request.nextUrl.pathname==='/api/tools/tiktok'||request.nextUrl.pathname==='/api/tools/tiktok/download'||request.nextUrl.pathname==='/api/home/ideas') {
    return NextResponse.next();
  }

  const inviteMatch=request.nextUrl.pathname.match(/^\/invite\/([A-Za-z0-9]{10})$/);
  if(inviteMatch){
    const code=inviteMatch[1].toUpperCase();
    if(REFERRAL_CODE.test(code)){
      const destination=request.nextUrl.clone();
      destination.pathname='/registro';
      destination.search='';
      destination.searchParams.set('ref',code);
      const redirect=NextResponse.redirect(destination,307);
      setReferralCookie(redirect,code);
      return redirect;
    }
  }

  const response=await updateSession(request);
  const referral=request.nextUrl.searchParams.get('ref')?.trim().toUpperCase();
  if(request.nextUrl.pathname==='/registro'&&referral&&REFERRAL_CODE.test(referral)){
    setReferralCookie(response,referral);
  }
  return response;
}

export const config={matcher:['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']};
