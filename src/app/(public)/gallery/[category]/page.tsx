import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listGalleryItems, listGallerySections } from "@/lib/content";
import { getSiteSettings } from "@/lib/site";
import { breadcrumbJsonLd, buildMetadataWith, type Crumb } from "@/lib/seo";
import { PageHero } from "@/components/public/page-hero";
import { GalleryGrid } from "@/components/public/gallery-grid";
import { GallerySectionNav } from "@/components/public/gallery-sections";
import { CtaSection } from "@/components/public/cta-section";
import { JsonLd } from "@/components/ui/json-ld";

type Props = { params: Promise<{ category: string }> };

async function load(slug: string) {
  const sections = await listGallerySections();
  return { sections, section: sections.find((s) => s.slug === slug) ?? null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const [settings, { section }] = await Promise.all([getSiteSettings(), load(category)]);
  if (!section) return {};
  return buildMetadataWith(settings, {
    title: `${section.name} — Gallery`,
    description: `${section.name} photographs of Rayan Premium Mobility's chauffeur-driven Force Urbania DX.`,
    path: `/gallery/${section.slug}`,
    image: section.cover?.url,
  });
}

/** One gallery category: only its photographs, with a switcher to the others. */
export default async function GalleryCategoryPage({ params }: Props) {
  const { category } = await params;
  const [settings, { sections, section }, items] = await Promise.all([
    getSiteSettings(),
    load(category),
    listGalleryItems({ categorySlug: category }),
  ]);
  if (!section || items.length === 0) notFound();

  const crumbs: Crumb[] = [
    { name: "Home", path: "/" },
    { name: "Gallery", path: "/gallery" },
    { name: section.name, path: `/gallery/${section.slug}` },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(settings, crumbs)} />

      <PageHero
        eyebrow="Gallery"
        title={section.name}
        intro={`${items.length} ${items.length === 1 ? "photograph" : "photographs"} of the Force Urbania DX. Tap any photograph to view it full size.`}
        crumbs={crumbs}
        size="compact"
        priority
      />

      {sections.length > 1 ? (
        <section className="tone-light border-mist-line border-b">
          <div className="shell py-5">
            <GallerySectionNav sections={sections} active={section.slug} />
          </div>
        </section>
      ) : null}

      <section className="tone-light section">
        <div className="shell">
          <GalleryGrid items={items} animate />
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
