import Script from 'next/script';
import { SEO_CONFIG } from '../../lib/seoConfig';

/**
 * Optional, env-gated GA4 / GTM loader.
 * Strictly inert unless real NEXT_PUBLIC_GA_MEASUREMENT_ID or NEXT_PUBLIC_GTM_ID is supplied.
 * Never loads third-party scripts or transmits private measurements, credentials, or payments.
 */
export function AnalyticsScripts() {
  const gaId = SEO_CONFIG.analytics.gaMeasurementId;
  const gtmId = SEO_CONFIG.analytics.gtmId;
  const validGa = gaId && /^G-[A-Z0-9]+$/i.test(gaId) ? gaId : null;
  const validGtm = gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId) ? gtmId : null;

  if (!validGa && !validGtm) return null;

  return (
    <>
      {validGtm && (
        <Script
          id="bt-gtm"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${validGtm}');`,
          }}
        />
      )}
      {validGa && !validGtm && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${validGa}`}
            strategy="afterInteractive"
          />
          <Script
            id="bt-ga4"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${validGa}',{anonymize_ip:true,send_page_view:true});`,
            }}
          />
        </>
      )}
    </>
  );
}
