import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GalleryCategorySummary } from "@/lib/content";

const plural = (n: number) => `${n} ${n === 1 ? "photograph" : "photographs"}`;

/** The /gallery overview: one card per category, never every photograph. */
export function GallerySectionCards({ sections }: { sections: GalleryCategorySummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {sections.map((section, index) => (
        <li
          key={section.slug}
          className="animate-[gallery-in_520ms_cubic-bezier(0.2,0.7,0.2,1)_both]"
          style={{ animationDelay: `${index * 70}ms` }}
        >
          <Link
            href={`/gallery/${section.slug}`}
            className="group media-frame relative block aspect-[4/5] overflow-hidden rounded-md sm:aspect-[3/4]"
          >
            {section.cover ? (
              <Image
                src={section.cover.url}
                alt=""
                fill
                sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            ) : null}
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
              <span>
                <span className="text-paper font-display block text-2xl leading-tight sm:text-3xl">
                  {section.name}
                </span>
                <span className="text-paper/80 text-micro mt-1 block">{plural(section.count)}</span>
              </span>
              <span
                aria-hidden="true"
                className="border-paper/40 text-paper group-hover:bg-paper group-hover:text-brand-dim inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors"
              >
                <ArrowUpRight size={18} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Switches between category pages, on each category page. */
export function GallerySectionNav({
  sections,
  active,
}: {
  sections: GalleryCategorySummary[];
  active: string;
}) {
  return (
    <nav aria-label="Gallery categories">
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
        {sections.map((section) => {
          const current = section.slug === active;
          return (
            <li key={section.slug} className="shrink-0">
              <Link
                href={`/gallery/${section.slug}`}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-small whitespace-nowrap transition-colors",
                  current
                    ? "border-brand bg-brand text-paper"
                    : "border-mist-line text-on-light-muted hover:border-brand hover:text-brand-dim",
                )}
              >
                {section.name}
                <span
                  className={cn(
                    "tabular rounded-full px-1.5 text-micro",
                    current ? "bg-paper/20" : "bg-mist",
                  )}
                >
                  {section.count}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
