import "server-only";

import { db } from "@/lib/db";
import { isMediaConfigured, listMedia } from "@/lib/media";

/**
 * Every image an editor can choose without typing a path.
 *
 * The image fields used to be bare text inputs: replacing a photograph meant
 * knowing the exact path of a file in the public site's `public/` folder,
 * which nobody outside this repository does. So in practice the pictures were
 * not replaceable from the dashboard at all.
 *
 * The media library alone is not enough to fix that, because it needs a Vercel
 * Blob token that is not configured yet and would list nothing. The site's
 * existing photography is already in the database, though — the gallery, the
 * vehicle shots and every hero image — so that is what this offers.
 */
export type ImageOption = {
  url: string;
  label: string;
  group: string;
};

/** Paths that exist in the repo rather than the database. */
const BUILT_IN: ImageOption[] = [];

function clean(rows: Array<{ url: string | null; label: string | null }>, group: string) {
  return rows
    .filter((r): r is { url: string; label: string | null } => Boolean(r.url))
    .map((r) => ({ url: r.url, label: r.label?.trim() || r.url, group }));
}

export async function listImageOptions(): Promise<ImageOption[]> {
  const [gallery, vehicleShots, vehicles, services, destinations, packages, media] =
    await Promise.all([
      db.galleryItem.findMany({
        orderBy: { sortOrder: "asc" },
        select: { url: true, title: true, alt: true },
      }),
      db.vehicleImage.findMany({
        orderBy: { sortOrder: "asc" },
        select: { url: true, alt: true },
      }),
      db.vehicle.findMany({ select: { heroImage: true, name: true } }),
      db.service.findMany({ select: { heroImage: true, name: true } }),
      db.destination.findMany({ select: { heroImage: true, name: true } }),
      db.package.findMany({ select: { heroImage: true, name: true } }),
      isMediaConfigured() ? listMedia() : Promise.resolve([]),
    ]);

  const options: ImageOption[] = [
    ...media.map((m) => ({ url: m.url, label: m.pathname, group: "Uploaded media" })),
    ...clean(
      gallery.map((g) => ({ url: g.url, label: g.title ?? g.alt })),
      "Gallery",
    ),
    ...clean(
      vehicleShots.map((v) => ({ url: v.url, label: v.alt })),
      "Vehicle photographs",
    ),
    ...clean(
      vehicles.map((v) => ({ url: v.heroImage, label: v.name })),
      "Fleet",
    ),
    ...clean(
      services.map((v) => ({ url: v.heroImage, label: v.name })),
      "Services",
    ),
    ...clean(
      destinations.map((v) => ({ url: v.heroImage, label: v.name })),
      "Destinations",
    ),
    ...clean(
      packages.map((v) => ({ url: v.heroImage, label: v.name })),
      "Packages",
    ),
    ...BUILT_IN,
  ];

  // The same file is often a hero in one place and a gallery item in another;
  // the first mention wins so the most specific group keeps it.
  const seen = new Set<string>();
  return options.filter((o) => (seen.has(o.url) ? false : (seen.add(o.url), true)));
}
