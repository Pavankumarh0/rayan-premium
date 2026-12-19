"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { onReopenConsent, reopenConsent, saveConsent, useConsent } from "./consent";
import { MetaContactClicks, MetaPixelRouteEvents } from "./meta-pixel";

type Ids = { gaId: string | null; gtmId: string | null; metaPixelId: string | null };
type TagWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  [key: `ga-disable-${string}`]: boolean | undefined;
};

/**
 * Analytics and advertising tags, loaded only after the visitor accepts.
 *
 * Before a choice, and after "Decline", no tag script is requested at all —
 * not loaded-and-paused — so no third-party cookie is set and no request
 * reaches Meta or Google.
 */
export function ConsentedAnalytics({ gaId, gtmId, metaPixelId }: Ids) {
  const consent = useConsent();
  const wasGranted = useRef(false);

  // Withdrawing consent mid-visit: the scripts are already in the page and
  // cannot be unloaded, so tell each to stop sending instead.
  useEffect(() => {
    if (consent === "granted") {
      wasGranted.current = true;
      return;
    }
    if (consent !== "denied" || !wasGranted.current) return;
    const w = window as unknown as TagWindow;
    if (metaPixelId && typeof w.fbq === "function") w.fbq("consent", "revoke");
    if (gaId) w[`ga-disable-${gaId}`] = true;
  }, [consent, gaId, metaPixelId]);

  return (
    <>
      {consent === "granted" ? <Tags gaId={gaId} gtmId={gtmId} metaPixelId={metaPixelId} /> : null}
      <CookieBanner consent={consent} />
    </>
  );
}

function Tags({ gaId, gtmId, metaPixelId }: Ids) {
  return (
    <>
      {metaPixelId ? (
        <>
          {/*
            Base code. The trailing loop flushes events that components tried
            to send before this ran — a detail page's ViewContent on a page
            someone landed on from an ad, or a Lead sent before the visitor
            answered the banner. PageView is sent first, so the order Meta
            sees matches what happened. "grant" undoes an earlier withdrawal
            in the same visit.
          */}
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('consent','grant');fbq('init','${metaPixelId}');fbq('track','PageView');var q=window.__rpmMetaQueue||[];window.__rpmMetaQueue=[];for(var i=0;i<q.length;i++){fbq.apply(null,q[i]);}`}
          </Script>
          <MetaRegrant />

          {/*
            useSearchParams suspends; the boundary keeps that contained to a
            component that renders nothing anyway.
          */}
          <Suspense fallback={null}>
            <MetaPixelRouteEvents />
          </Suspense>
          <MetaContactClicks />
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
            {`window['ga-disable-${gaId}']=false;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      ) : null}
    </>
  );
}

/**
 * next/script runs an inline script once per page load, so re-accepting after
 * a withdrawal in the same visit would not re-run the base code's "grant".
 */
function MetaRegrant() {
  useEffect(() => {
    const w = window as unknown as TagWindow;
    if (typeof w.fbq === "function") w.fbq("consent", "grant");
  }, []);
  return null;
}

function CookieBanner({ consent }: { consent: ReturnType<typeof useConsent> }) {
  const [reopened, setReopened] = useState(false);
  useEffect(() => onReopenConsent(() => setReopened(true)), []);

  const open = consent === "unset" || reopened;
  if (!open) return null;

  function choose(value: "granted" | "denied") {
    saveConsent(value);
    setReopened(false);
  }

  return (
    <section
      role="region"
      aria-label="Cookie preferences"
      className="no-print border-mist-line bg-paper text-on-light fixed inset-x-3 bottom-3 z-50 rounded-2xl border p-5 shadow-[0_18px_48px_-16px_rgb(0_0_0/0.45)] sm:inset-x-auto sm:left-5 sm:bottom-5 sm:max-w-md"
    >
      <p className="text-small font-semibold">We use cookies</p>
      <p className="text-on-light-muted text-micro mt-1.5">
        With your permission we use analytics and advertising cookies (Meta and Google) to
        understand how the site is used and to measure our ads. The site works fully either way.{" "}
        <Link href="/privacy-policy" className="text-brand-dim underline underline-offset-2">
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" className="btn btn-brand btn-sm" onClick={() => choose("granted")}>
          Accept
        </button>
        <button
          type="button"
          className="btn btn-outline-dark btn-sm"
          onClick={() => choose("denied")}
        >
          Decline
        </button>
      </div>
    </section>
  );
}

/** "Cookie settings" in the footer: shows the banner again to change a choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={reopenConsent}>
      Cookie settings
    </button>
  );
}
