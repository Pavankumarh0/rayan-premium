import Link from "next/link";
import { FileDown, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSiteSettings, contactLinks } from "@/lib/site";
import { BROCHURES } from "@/lib/brochures";
import { BrochureMenu } from "./brochure-menu";

/**
 * Call and WhatsApp buttons.
 *
 * Both are omitted entirely until the numbers are filled in under Settings →
 * Contact details. When neither exists, a single enquiry-page button is shown
 * instead, so the call to action never dead-ends on a fake number.
 */
export async function ContactButtons({
  message,
  variant = "dark",
  className,
  fallbackLabel = "Send an enquiry",
  fallback = "button",
  emphasis = "primary",
}: {
  /** Prefills the WhatsApp message with page context. */
  message?: string;
  variant?: "dark" | "light";
  className?: string;
  fallbackLabel?: string;
  /**
   * What to show when no phone or WhatsApp number is configured yet.
   * Pass "none" where the surrounding block already offers an enquiry link,
   * so the page does not end up with two identical primary buttons.
   */
  fallback?: "button" | "none";
  /**
   * "secondary" renders outlined buttons, for when the surrounding block
   * already has its own solid primary — two solid greens side by side read as
   * a mistake rather than a hierarchy.
   */
  emphasis?: "primary" | "secondary";
}) {
  const settings = await getSiteSettings();
  const contact = contactLinks(settings, message);

  if (!contact.phoneHref && !contact.whatsappHref) {
    if (fallback === "none") return null;
    return (
      <div className={cn("flex flex-wrap items-center gap-3", className)}>
        <Link href="/contact" className="btn btn-brand">
          {fallbackLabel}
        </Link>
      </div>
    );
  }

  const outlined = variant === "dark" ? "btn-outline-light" : "btn-outline-dark";
  const callStyle = emphasis === "secondary" ? outlined : "btn-brand";

  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {contact.phoneHref ? (
        <a href={contact.phoneHref} className={cn("btn", callStyle)}>
          <Phone size={16} strokeWidth={1.75} aria-hidden="true" />
          <span className="tabular">{contact.phone}</span>
        </a>
      ) : null}

      {contact.whatsappHref ? (
        <a
          href={contact.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("btn", outlined)}
        >
          <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" />
          WhatsApp
        </a>
      ) : null}

      <BrochureMenu buttonClassName={outlined} />
    </div>
  );
}

/** Persistent WhatsApp affordance on small screens. */
export async function FloatingWhatsApp({ message }: { message?: string }) {
  const settings = await getSiteSettings();
  const contact = contactLinks(settings, message);
  if (!contact.whatsappHref) return null;

  const brochure = BROCHURES[0];

  return (
    <>
      {/* The brochure, stacked just above WhatsApp. */}
      <a
        href={brochure.href}
        target="_blank"
        rel="noopener"
        className="no-print bg-paper text-brand-dim border-mist-line hover:text-brand fixed right-[1.5625rem] z-40 inline-flex items-center justify-center rounded-full border shadow-[0_14px_34px_-14px_rgb(0_0_0/0.55)] transition-colors lg:hidden"
        style={{ height: "2.625rem", width: "2.625rem", bottom: "5.25rem" }}
      >
        <FileDown size={19} strokeWidth={1.75} aria-hidden="true" />
        <span className="sr-only">Download the brochure (PDF)</span>
      </a>
      <a
        href={contact.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="no-print bg-brand text-on-dark hover:bg-brand-dim fixed right-5 bottom-5 z-40 inline-flex h-13 w-13 items-center justify-center rounded-full shadow-[0_14px_34px_-12px_rgb(0_0_0/0.7)] transition-colors lg:hidden"
        style={{ height: "3.25rem", width: "3.25rem" }}
      >
        <MessageCircle size={23} strokeWidth={1.75} aria-hidden="true" />
        <span className="sr-only">Enquire on WhatsApp</span>
      </a>
    </>
  );
}
