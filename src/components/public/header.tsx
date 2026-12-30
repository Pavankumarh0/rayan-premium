import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { getSiteMenus, getSiteSettings, contactLinks } from "@/lib/site";
import { listGallerySections, type NavNode } from "@/lib/content";
import { settingOrNull, settingText } from "@/lib/settings";
import { Wordmark } from "./wordmark";
import { BROCHURES } from "@/lib/brochures";
import { SiteNav } from "./site-nav";

export async function Header() {
  const [settings, menus, gallery] = await Promise.all([
    getSiteSettings(),
    getSiteMenus(),
    listGallerySections(),
  ]);
  const contact = contactLinks(settings);
  const items = withDownloads(withGalleryDropdown(menus.header, gallery));

  const brandName = settingText(settings, "brand.name") || "Rayan Premium Mobility";
  const shortName = settingText(settings, "brand.shortName") || brandName;
  const logo = settingOrNull(settings, "brand.logoImage");
  const announcement = settingOrNull(settings, "display.announcement");
  const announcementUrl = settingOrNull(settings, "display.announcementUrl");

  // Passed into the client nav as a slot, so the logo stays server-rendered.
  const logoSlot = (
    <Link href="/" aria-label={`${brandName} — home`} className="inline-flex items-center">
      {logo ? (
        <Image
          src={logo}
          alt={brandName}
          width={240}
          height={88}
          priority
          className="h-9 w-auto object-contain lg:h-12"
        />
      ) : (
        <Wordmark name={brandName} shortName={shortName} />
      )}
    </Link>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {announcement ? (
        <div className="bg-brand text-on-dark text-micro">
          <div className="shell-wide flex min-h-9 items-center justify-center py-1.5 text-center">
            {announcementUrl ? (
              <Link href={announcementUrl} className="inline-flex items-center gap-1.5 hover:underline">
                {announcement}
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            ) : (
              <span>{announcement}</span>
            )}
          </div>
        </div>
      ) : null}

      <SiteNav
        logo={logoSlot}
        items={items}
        ctaLabel="Enquire"
        ctaUrl="/contact"
        phoneHref={contact.phoneHref}
        phoneLabel={contact.phone}
      />
    </header>
  );
}

/**
 * Turns the header's Gallery link into a dropdown of its categories, so a
 * visitor goes straight to Interiors or Exteriors instead of a page of every
 * photograph. Built from the gallery itself rather than from Navigation in the
 * dashboard, so a new category appears here as soon as it has a photograph.
 * A Gallery item someone has already given children in the dashboard is left
 * alone.
 */
function withGalleryDropdown(
  items: NavNode[],
  sections: Awaited<ReturnType<typeof listGallerySections>>,
): NavNode[] {
  if (sections.length < 2) return items;
  return items.map((item) => {
    if (item.url.replace(/\/$/, "") !== "/gallery" || item.children.length > 0) return item;
    return {
      ...item,
      children: [
        ...sections.map((section) => ({
          id: `${item.id}-${section.slug}`,
          label: section.name,
          url: `/gallery/${section.slug}`,
          description: `${section.count} ${section.count === 1 ? "photograph" : "photographs"}`,
          openInNewTab: false,
          children: [],
        })),
        {
          id: `${item.id}-overview`,
          label: "All categories",
          url: "/gallery",
          description: null,
          openInNewTab: false,
          children: [],
        },
      ],
    };
  });
}

/**
 * Adds a Downloads dropdown listing the brochure, company profile, business
 * portfolio and the original deck (see lib/brochures.ts). Each file opens in a
 * new tab. The parent has no page of its own, so its url is empty: on desktop
 * it is a button already, and the mobile menu renders it as a toggle.
 */
function withDownloads(items: NavNode[]): NavNode[] {
  if (items.some((item) => item.id === "downloads")) return items;
  return [
    ...items,
    {
      id: "downloads",
      label: "Downloads",
      url: "",
      description: null,
      openInNewTab: false,
      children: BROCHURES.map((file) => ({
        id: `downloads-${file.href}`,
        label: file.label,
        url: file.href,
        description: file.detail,
        openInNewTab: true,
        children: [],
      })),
    },
  ];
}
