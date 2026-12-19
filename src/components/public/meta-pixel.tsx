"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { readConsent } from "./consent";

/**
 * Meta Pixel events.
 *
 * The base code (loader, init, first PageView) is in analytics.tsx and is
 * rendered by the public layout, so it is on every page of the site. This
 * module adds the events on top of it:
 *
 *   PageView     every client-side route change after the first
 *   ViewContent  vehicle, service, route and package pages, and Tariffs
 *   Lead         a successfully submitted enquiry form
 *   Contact      a click on any phone, WhatsApp or email link
 *
 * Each one fires exactly once per occurrence. The guards that make that true
 * are explained where they sit, because every one of them exists to stop a
 * specific double count.
 */

type MetaEvent = "PageView" | "ViewContent" | "Lead" | "Contact";
type Fbq = (...args: unknown[]) => void;
type PixelWindow = Window & { fbq?: Fbq; __rpmMetaQueue?: unknown[][] };

/**
 * Sends a standard event, or holds it until the pixel has loaded.
 *
 * The base code is injected after hydration, so on a page someone lands on
 * directly — which is every ad click — a component's effect runs before `fbq`
 * exists. Calling it then would silently drop the event; ViewContent on an ad
 * landing page would never be reported at all. Held events are flushed by the
 * base code right after its own PageView (see analytics.tsx).
 *
 * Cookie consent (see consent.ts):
 *   - declined: the event is dropped, never held.
 *   - not answered yet: the event is held, and sent only if the visitor then
 *     accepts — so an enquiry sent before answering the banner still counts.
 *   - PageView is never held: the base code sends one for the page the
 *     visitor is on when it loads, so a held one would double-count it.
 *
 * With no pixel configured the queue is simply never read, so this is safe to
 * call unconditionally.
 */
export function trackMetaEvent(event: MetaEvent, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (readConsent() === "denied") return;
  const w = window as PixelWindow;
  const args: unknown[] = params ? ["track", event, params] : ["track", event];
  if (typeof w.fbq === "function") w.fbq(...args);
  else if (event !== "PageView") (w.__rpmMetaQueue ??= []).push(args);
}

// ---------------------------------------------------------------------------
// PageView on client-side navigation
// ---------------------------------------------------------------------------

/**
 * The base code tracks one PageView when it loads. This site navigates
 * client-side, so without this a visitor who browses five pages is reported
 * as one view, understating every campaign.
 *
 * The first render is skipped because the base code has already sent that
 * view; firing here too would double-count every landing.
 */
export function MetaPixelRouteEvents() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    trackMetaEvent("PageView");
  }, [pathname, searchParams]);

  return null;
}

// ---------------------------------------------------------------------------
// ViewContent on detail pages
// ---------------------------------------------------------------------------

/**
 * Rendered by a detail page to report that its content was viewed.
 *
 * Keyed on the content id rather than on mount, so React's development
 * double-invoke cannot report the same view twice, while moving from one
 * vehicle to another still reports both.
 */
export function MetaViewContent({
  id,
  name,
  category,
}: {
  id: string;
  name: string;
  category: string;
}) {
  const reported = useRef<string | null>(null);

  useEffect(() => {
    if (reported.current === id) return;
    reported.current = id;
    trackMetaEvent("ViewContent", {
      content_ids: [id],
      content_name: name,
      content_category: category,
    });
  }, [id, name, category]);

  return null;
}

// ---------------------------------------------------------------------------
// Contact on phone, WhatsApp and email clicks
// ---------------------------------------------------------------------------

type ContactMethod = "phone" | "whatsapp" | "email" | "sms";

const WHATSAPP_HOSTS = /^https?:\/\/(?:wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|chat\.whatsapp\.com)\//;

function contactMethod(href: string): ContactMethod | null {
  const h = href.trim().toLowerCase();
  if (h.startsWith("tel:")) return "phone";
  if (h.startsWith("mailto:")) return "email";
  if (h.startsWith("sms:")) return "sms";
  if (h.startsWith("whatsapp:") || WHATSAPP_HOSTS.test(h)) return "whatsapp";
  return null;
}

/** Two reports of one tap closer together than this are the same tap. */
const SAME_TAP_MS = 1500;

/**
 * One listener on the document for every contact link on the site.
 *
 * Phone and WhatsApp links are rendered in the header, footer, floating
 * buttons, contact page and in page sections an editor writes in the
 * dashboard. Wiring each one by hand would miss the next one somebody adds;
 * listening at the document catches all of them, including links that do not
 * exist yet.
 *
 * Capture phase, so a component that stops the click from bubbling cannot hide
 * it. A repeat of the same method inside SAME_TAP_MS is dropped, because a
 * double-tap, or a touch that the browser also reports as a click, is one
 * contact, not two.
 *
 * The parameters say how and where, never which number: the visitor's choice
 * is the signal, and the business's number adds nothing.
 */
export function MetaContactClicks() {
  useEffect(() => {
    const last = new Map<ContactMethod, number>();

    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[href]");
      if (!link) return;

      const method = contactMethod(link.getAttribute("href") ?? "");
      if (!method) return;

      const now = Date.now();
      if (now - (last.get(method) ?? 0) < SAME_TAP_MS) return;
      last.set(method, now);

      trackMetaEvent("Contact", {
        contact_method: method,
        content_name:
          method === "phone"
            ? "Phone call"
            : method === "whatsapp"
              ? "WhatsApp"
              : method === "email"
                ? "Email"
                : "SMS",
        page_path: window.location.pathname,
      });
    }

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
