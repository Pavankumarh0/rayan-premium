import { Suspense } from "react";
import Script from "next/script";
import { MetaContactClicks, MetaPixelRouteEvents } from "./meta-pixel";

/**
 * Analytics tags, loaded only when an ID has been entered in the admin.
 *
 * `afterInteractive` keeps them off the critical path, so an empty or slow
 * analytics endpoint cannot hurt LCP.
 */
export function Analytics({
  gaId,
  gtmId,
  metaPixelId,
}: {
  gaId: string | null;
  gtmId: string | null;
  metaPixelId: string | null;
}) {
  if (!gaId && !gtmId && !metaPixelId) return null;

  return (
    <>

      {metaPixelId ? (
        <>
          {/*
            Base code. The trailing loop flushes events that components tried
            to send before this ran — a detail page's ViewContent, on a page
            someone landed on from an ad, fires before the pixel exists and
            would otherwise be lost. PageView is sent first, so the order
            Meta sees matches what happened.
          */}
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixelId}');fbq('track','PageView');var q=window.__rpmMetaQueue||[];window.__rpmMetaQueue=[];for(var i=0;i<q.length;i++){fbq.apply(null,q[i]);}`}
          </Script>

          {/*
            useSearchParams suspends, and an unwrapped suspending hook opts
            the whole route out of static rendering. A boundary keeps that
            contained to a component that renders nothing anyway.
          */}
          <Suspense fallback={null}>
            <MetaPixelRouteEvents />
          </Suspense>
          <MetaContactClicks />

          {/*
            The no-JavaScript fallback Meta's own installer emits. It is the
            only way a visitor with scripting off is counted at all.
          */}
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${encodeURIComponent(metaPixelId)}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      ) : null}

      {gtmId ? (
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      ) : null}

      {gaId ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      ) : null}
    </>
  );
}
