import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { getSystemPage, listGallerySections } from "@/lib/content";
import { getSiteSettings } from "@/lib/site";
import { breadcrumbJsonLd, buildMetadataWith, type Crumb } from "@/lib/seo";
import { PageHero } from "@/components/public/page-hero";
import { GallerySectionCards } from "@/components/public/gallery-sections";
import { CtaSection } from "@/components/public/cta-section";
import { JsonLd } from "@/components/ui/json-ld";

type Props = { searchParams: Promise<{ category?: string }> };

const CRUMBS: Crumb[] = [
  { name: "Home", path: "/" },
  { name: "Gallery", path: "/gallery" },
];

export async function generateMetadata(): Promise<Metadata> {
  const [settings, page] = await Promise.all([getSiteSettings(), getSystemPage("gallery")]);
  return buildMetadataWith(settings, {
    title: page?.metaTitle ?? page?.title ?? "Gallery",
    description: page?.metaDescription,
    path: "/gallery",
    image: page?.ogImage,
    noindex: page?.noindex,
    canonicalOverride: page?.canonicalUrl,
  });
}

/**
 * The gallery overview: a card per category (Exteriors, Interiors, …), each
 * opening that category's own page. Photographs are never all on one page.
 */
export default async function GalleryPage({ searchParams }: Props) {
  // The filter used to live in ?category=; keep those links working.
  const { category } = await searchParams;
  if (category && /^[a-z0-9-]+$/.test(category)) permanentRedirect(`/gallery/${category}`);

  const [settings, page, sections] = await Promise.all([
    getSiteSettings(),
    getSystemPage("gallery"),
    listGallerySections(),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(settings, CRUMBS)} />

      <PageHero
        eyebrow={page?.heroEyebrow ?? "Gallery"}
        title={page?.title ?? "Gallery"}
        intro={page?.heroIntro ?? "Exterior, interior and onboard amenity photographs of the Force Urbania DX."}
        crumbs={CRUMBS}
        size="compact"
        priority
      />

      <section className="tone-light section">
        <div className="shell">
          {sections.length === 0 ? (
            <p className="lede shell-measure text-center">
              Photographs are being added. Please get in touch to arrange a viewing.
            </p>
          ) : (
            <GallerySectionCards sections={sections} />
          )}
        </div>
      </section>

      <CtaSection
        eyebrow="See it in person"
        heading="Plan your journey"
        body="Share your travel date, pickup location, destination, group size and trip duration to receive availability details and a rental quotation."
        primaryLabel="Contact us"
        primaryUrl="/contact"
        variant="panel"
      />
    </>
  );
}
