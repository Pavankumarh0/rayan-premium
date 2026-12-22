import type { Metadata } from "next";
import { getSystemPage, listGalleryCategories, listGalleryItems } from "@/lib/content";
import { getSiteSettings } from "@/lib/site";
import { breadcrumbJsonLd, buildMetadataWith, type Crumb } from "@/lib/seo";
import { PageHero } from "@/components/public/page-hero";
import { GalleryBrowser } from "@/components/public/gallery-browser";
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

export default async function GalleryPage({ searchParams }: Props) {
  const { category } = await searchParams;

  const [settings, page, categories, items] = await Promise.all([
    getSiteSettings(),
    getSystemPage("gallery"),
    listGalleryCategories(),
    // Everything, so the filter can switch instantly on the page.
    listGalleryItems(),
  ]);

  const active = categories.find((c) => c.slug === category);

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

      <GalleryBrowser
        items={items}
        categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
        initialCategory={active?.slug ?? null}
      />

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
