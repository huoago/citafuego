import type { Metadata, Viewport } from 'next';
import './design-tokens.css';
import './globals.css';
import './redesign.css';
import './v14-onboarding-fixes.css';
import './v15-public-polish.css';
import './v16-dark-theme-readability.css';
import './v17-photo-review.css';
import './v18-activation-ux.css';
import './v19-trust-theme.css';
import './site-shell.css';
import './session-continuity.css';
import './control-contrast-brand.css';
import './profile-detail.css';
import './commercial.css';
import './showcase.css';
import './gifts.css';
import './interface.css';
import './astro.css';
import './public-showcase.css';
import './directories.css';
import { SiteAdPlacement } from '@/components/site-ad-placement';
import { GlobalSiteNav } from '@/components/global-site-nav';
import { SiteLanguageProvider } from '@/components/site-language';
import { SiteServiceRail } from '@/components/site-service-rail';
import { MerchantPageView } from '@/components/analytics/merchant-page-view';
import { AnalyticsConsentBanner, GoogleAnalytics } from '@/components/analytics/google-analytics';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase:new URL(SITE_URL),
  title:{default:DEFAULT_TITLE,template:'%s · CitaFuego'},
  description:DEFAULT_DESCRIPTION,
  applicationName:SITE_NAME,
  alternates:{canonical:'/'},
  openGraph:{
    type:'website',
    url:SITE_URL,
    siteName:SITE_NAME,
    locale:'es_PE',
    title:DEFAULT_TITLE,
    description:DEFAULT_DESCRIPTION,
    images:[{url:'/opengraph-image',width:1200,height:630,alt:'CitaFuego — herramientas gratis, astrología y regalos digitales'}],
  },
  twitter:{
    card:'summary_large_image',
    title:DEFAULT_TITLE,
    description:DEFAULT_DESCRIPTION,
    images:['/twitter-image'],
  },
  verification:{
    google:process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other:{
      'msvalidate.01':process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || '',
    },
  },
  manifest:'/manifest.webmanifest',
  icons:{icon:[{url:'/fuego-icon-32.png',sizes:'32x32',type:'image/png'},{url:'/fuego-icon-48.png',sizes:'48x48',type:'image/png'}],apple:{url:'/fuego-icon-180.png',sizes:'180x180',type:'image/png'}},
  appleWebApp:{capable:true,title:'CitaFuego',statusBarStyle:'default'},
};

export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#ffffff'};

const websiteJsonLd={
  '@context':'https://schema.org',
  '@type':'WebSite',
  '@id':`${SITE_URL}/#website`,
  url:SITE_URL,
  name:SITE_NAME,
  inLanguage:'es-PE',
  description:DEFAULT_DESCRIPTION,
};
const organizationJsonLd={
  '@context':'https://schema.org',
  '@type':'Organization',
  '@id':`${SITE_URL}/#organization`,
  name:SITE_NAME,
  url:SITE_URL,
  logo:`${SITE_URL}/fuego-icon-192.png`,
};
const serviceWorkerRegistration=`(()=>{if(!('serviceWorker'in navigator))return;const register=()=>navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(registration=>registration.update()).catch(()=>undefined);if(document.readyState==='complete')void register();else window.addEventListener('load',()=>void register(),{once:true});})();`;

export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){
  return <html lang="es-PE"><body>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(websiteJsonLd)}} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(organizationJsonLd)}} />
    <script dangerouslySetInnerHTML={{__html:serviceWorkerRegistration}} />
    <SiteLanguageProvider>
      <GlobalSiteNav/>
      {children}
      <SiteAdPlacement/>
      <SiteServiceRail/>
    </SiteLanguageProvider>
    <GoogleAnalytics/>
    <MerchantPageView/>
    <AnalyticsConsentBanner/>
  </body></html>;
}
