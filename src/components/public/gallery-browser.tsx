"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { GalleryEntry } from "@/lib/content";
import { GalleryGrid } from "./gallery-grid";

export type GalleryFilter = { slug: string; name: string };

/**
 * The gallery with its category filter.
 *
 * Every published photograph is sent once and filtered here, so choosing
 * "Interiors" is instant: no page load, no jump back to the top, and the
 * lightbox then pages through interiors only. The address bar follows the
 * choice (?category=interiors) so a filtered view can be shared or
 * bookmarked, and the server renders that same view when it is opened.
 */
export function GalleryBrowser({
  items,
  categories,
  initialCategory,
}: {
  items: GalleryEntry[];
  categories: GalleryFilter[];
  initialCategory: string | null;
}) {
  const [active, setActive] = useState<string | null>(initialCategory);

  // Only categories that have a published photograph get a button.
  const filters = useMemo(
    () =>
      categories
        .map((c) => ({ ...c, count: items.filter((i) => i.categorySlug === c.slug).length }))
        .filter((c) => c.count > 0),
    [categories, items],
  );

  const shown = useMemo(
    () => (active ? items.filter((i) => i.categorySlug === active) : items),
    [items, active],
  );

  const activeName = filters.find((f) => f.slug === active)?.name;

  function choose(slug: string | null) {
    setActive(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("category", slug);
    else url.searchParams.delete("category");
    // replaceState: a filter is a view of this page, not a new page, so Back
    // leaves the gallery rather than stepping through every tap.
    window.history.replaceState(window.history.state, "", url);
  }

  return (
    <>
      {filters.length > 1 ? (
        <section className="tone-light border-mist-line border-b">
          <div className="shell py-5">
            <div
              role="group"
              aria-label="Filter photographs by category"
              // Scrolls sideways on a phone instead of wrapping onto a second
              // and third row.
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              <FilterButton label="All" count={items.length} pressed={active === null} onClick={() => choose(null)} />
              {filters.map((f) => (
                <FilterButton
                  key={f.slug}
                  label={f.name}
                  count={f.count}
                  pressed={active === f.slug}
                  onClick={() => choose(f.slug)}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="tone-light section">
        <div className="shell">
          <p aria-live="polite" className="text-on-light-faint text-micro mb-5">
            {shown.length} {shown.length === 1 ? "photograph" : "photographs"}
            {activeName ? ` · ${activeName}` : ""}
          </p>

          {shown.length === 0 ? (
            <p className="lede shell-measure text-center">
              Photographs are being added. Please get in touch to arrange a viewing.
            </p>
          ) : (
            // Keyed on the filter so the lightbox closes and the photographs
            // animate in afresh for each category.
            <GalleryGrid key={active ?? "all"} items={shown} animate />
          )}
        </div>
      </section>
    </>
  );
}

function FilterButton({
  label,
  count,
  pressed,
  onClick,
}: {
  label: string;
  count: number;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-small whitespace-nowrap transition-colors",
        pressed
          ? "border-brand bg-brand text-paper"
          : "border-mist-line text-on-light-muted hover:border-brand hover:text-brand-dim",
      )}
    >
      {label}
      <span
        className={cn(
          "tabular rounded-full px-1.5 text-micro",
          pressed ? "bg-paper/20" : "bg-mist",
        )}
      >
        {count}
      </span>
    </button>
  );
}
