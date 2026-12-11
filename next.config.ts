import type { NextConfig } from 'next';
import { localConversionPaths } from './src/lib/local-tools/paths';
import { widgets } from './src/lib/local-tools/widgets';

const csp=["default-src 'self'","base-uri 'self'","object-src 'none'","frame-ancestors 'none'","form-action 'self'","script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https:","media-src 'self' blob: https:","font-src 'self' data:","connect-src 'self' https://tiles.openfreemap.org https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com","frame-src https://challenges.cloudflare.com","worker-src 'self' blob:","manifest-src 'self'","upgrade-insecure-requests"].join('; ');

const securityHeaders=[
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
  {key:'Permissions-Policy',value:'camera=(self), geolocation=(self), microphone=(self)'},
  {key:'Cross-Origin-Opener-Policy',value:'same-origin'},
  {key:'Strict-Transport-Security',value:'max-age=63072000; includeSubDomains; preload'},
  {key:'X-DNS-Prefetch-Control',value:'off'},
  {key:'Content-Security-Policy',value:csp},
];

const localConversionHeaders=securityHeaders.map(header=>header.key==='Content-Security-Policy'
  ? {...header,value:header.value.replace(/connect-src [^;]+/,"connect-src 'self'")}
  : header);

const yapeSecurityHeaders=securityHeaders.map((header)=>header.key !== 'Content-Security-Policy' ? header : {
  ...header,
  value: header.value
    .replace("script-src 'self'", "script-src 'self' https://sdk.mercadopago.com")
    .replace("connect-src 'self'", "connect-src 'self' https://api.mercadopago.com https://sdk.mercadopago.com")
    .replace("frame-src https://challenges.cloudflare.com", "frame-src https://challenges.cloudflare.com https://sdk.mercadopago.com"),
});

const privateRouteHeaders=[{key:'X-Robots-Tag',value:'noindex, nofollow, noarchive, nosnippet'}];
const privateRoutePatterns=[
  '/admin/:path*',
  '/api/:path*',
  '/chat/:path*',
  '/chat-privado/:path*',
  '/chats/:path*',
  '/messages/:path*',
  '/account/:path*',
  '/cuenta/:path*',
  '/configuracion/:path*',
  '/settings/:path*',
  '/verification/:path*',
  '/verificacion/:path*',
  '/private-album/:path*',
  '/album-privado/:path*',
  '/perfil/:path*',
  '/matches/:path*',
  '/likes/:path*',
  '/para-ti/:path*',
  '/descubrir/:path*',
  '/stories/:path*',
  '/blog/:path*',
  '/guardados/:path*',
  '/albumes/:path*',
  '/premium/:path*',
  '/onboarding/:path*',
  '/registro/:path*',
  '/iniciar-sesion',
  '/recuperar/:path*',
  '/verificar-email/:path*',
  '/bloqueados/:path*',
  '/reportes/:path*',
  '/usuario/:path*',
  '/citas/:path*',
  '/me/:path*',
  '/invitar/:path*',
  '/gifts/historia/ver',
  '/gifts/s/:path*',
  '/gifts/amigo-secreto/e/:path*',
  '/gifts/ai-music',
  '/gifts/ai-video',
  '/shop/edition/:path*',
  '/shop/:slug/descarga',
];

const nextConfig:NextConfig={
  experimental:{serverActions:{bodySizeLimit:'4300kb'}},
  reactStrictMode:true,
  poweredByHeader:false,
  images:{
    remotePatterns:[{protocol:'https',hostname:'**.supabase.co'}],
    formats:['image/avif','image/webp'],
  },
  async redirects(){
    const closedGames = [
      '/games/:path*',
      '/tools/juegos-para-fiestas',
      '/tools/verdad-o-reto',
      '/tools/test-de-amistad',
      '/gifts/sorteador-de-nombres',
      '/gifts/ruleta-de-nombres',
    ];
    return [
      ...closedGames.flatMap((source) => [source, '/:locale(en|pt|zh)' + source]
        .map((path) => ({source: path, destination: '/astro', permanent: false}))),
      {source:'/citas/peru',destination:'/peru',permanent:true},
      {source:'/citas/callao',destination:'/callao',permanent:true},
      {source:'/citas/lima',destination:'/lima',permanent:true},
      {source:'/citas/lima/:distrito',destination:'/lima/:distrito',permanent:true},
          {source:'/swipe',destination:'/explorar',permanent:true},
    {source:'/chat-privado',destination:'/ayuda',permanent:true},
    {source:'/random-connect',destination:'/explorar',permanent:true},
    {source:'/match-intelligence',destination:'/explorar',permanent:true},
    {source:'/para-ti-info',destination:'/explorar',permanent:true},
    {source:'/como-funciona',destination:'/explorar',permanent:true},
{source:'/login',destination:'/iniciar-sesion',permanent:true},
    {source:'/swipe',destination:'/explorar',permanent:true},
    {source:'/chat-privado',destination:'/ayuda',permanent:true},
    {source:'/random-connect',destination:'/explorar',permanent:true},
    {source:'/match-intelligence',destination:'/explorar',permanent:true},
    {source:'/para-ti-info',destination:'/explorar',permanent:true},
    {source:'/como-funciona',destination:'/explorar',permanent:true},
      {source:'/signup',destination:'/registro',permanent:true},
      {source:'/register',destination:'/registro',permanent:true},
      {source:'/apps/imagenes',destination:'/tools/imagenes',permanent:true},
      {source:'/comunidad',destination:'/community-guidelines',permanent:true},
      {source:'/seguridad',destination:'/safety',permanent:true},
    ];
  },
  async headers(){
    return [
      {source:'/:path*',headers:securityHeaders},
      {source:'/:path((?!tools/widget/).*)',headers:[{key:'X-Frame-Options',value:'DENY'}]},
      ...widgets.map(({slug})=>({
        source:'/tools/widget/'+slug,
        headers:[{
          key:'Content-Security-Policy',
          value:csp.replace("frame-ancestors 'none'","frame-ancestors https: http:")
            .replace("form-action 'self'","form-action 'none'")
            .replace(/connect-src [^;]+/,"connect-src 'self'")
            .replace(/script-src [^;]+/,"script-src 'self' 'unsafe-inline'"),
        },{key:'Referrer-Policy',value:'no-referrer'}],
      })),
      {source:'/boost/yape',headers:yapeSecurityHeaders},
      {source:'/shop/:path*',headers:yapeSecurityHeaders},
      ...Array.from(localConversionPaths, source=>({source,headers:localConversionHeaders})),
      ...['/gifts/historia','/gifts/historia/ver'].map(source=>({source,headers:[{key:'Content-Security-Policy',value:csp.replace(/script-src [^;]+/,"script-src 'self' 'unsafe-inline'").replace(/connect-src [^;]+/,"connect-src 'self'").replace(/img-src [^;]+/,"img-src 'self' data: blob: https://tile.openstreetmap.org").replace(/media-src [^;]+/,"media-src 'self' blob: data:").replace(/frame-src [^;]+/,"frame-src 'none'")},{key:'Referrer-Policy',value:'no-referrer'}]})),
      {source:'/tools/restaurar-fotos',headers:[{key:'Content-Security-Policy',value:csp.replace(/script-src [^;]+/,"script-src 'self' 'unsafe-inline'").replace(/connect-src [^;]+/,"connect-src 'self'").replace(/img-src [^;]+/,"img-src 'self' data: blob:").replace(/frame-src [^;]+/,"frame-src 'none'")},{key:'Referrer-Policy',value:'no-referrer'}]},
      ...['/media-runtime/mediabunny-mp3-encoder.worker.js', '/ocr-runtime/worker.min.js'].map(source => ({ source, headers: [{
        key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'",
      }] })),
      ...privateRoutePatterns.map((source)=>({source,headers:privateRouteHeaders})),
      ...['/gifts/s/:path*', '/gifts/amigo-secreto/e/:path*'].map((source)=>({
        source,headers:[{key:'Referrer-Policy',value:'no-referrer'}],
      })),
    ];
  },
};

export default nextConfig;
