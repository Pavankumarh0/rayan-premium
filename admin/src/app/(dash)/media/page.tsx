import type { Metadata } from "next";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { EmptyState, PageHeader } from "@/components/ui";
import { UploadForm } from "./upload-form";
import { CopyUrl } from "./copy-url";
import { listMedia } from "@/lib/media";
import { deleteMedia } from "./actions";

export const metadata: Metadata = { title: "Media" };
export const dynamic = "force-dynamic";

function size(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default async function MediaPage() {
  await requireUser();

  const items = await listMedia();
  // Files are served by the public site, so thumbnails load from there.
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

  return (
    <>
      <PageHeader
        title="Media"
        description="Every image uploaded from the dashboard, stored in the site\u2019s own database."
      />

      <section className="card card-pad mb-5">
        <h2 className="border-line mb-4 border-b pb-2 text-base">Upload</h2>
        <UploadForm />
        <p className="text-ink-faint mt-3 text-sm">
          Every image field on the dashboard also has its own Upload button, so you rarely need
          to come here first. Photographs are resized to the web size in your browser before
          they are sent.
        </p>
      </section>

      {items.length === 0 ? (
        <EmptyState
          title="Nothing uploaded yet"
          description="Images you upload appear here with their address, ready to paste into any image field."
        />
      ) : null}

      {items.length > 0 ? (
        <section className="card card-pad">
          <h2 className="border-line mb-4 border-b pb-2 text-base">
            Uploaded
            <span className="text-ink-faint ml-2 text-sm font-normal">
              {items.length} {items.length === 1 ? "image" : "images"}
            </span>
          </h2>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li key={item.id} className="border-line overflow-hidden rounded-md border">
                <span className="bg-surface-sunken relative block aspect-[4/3]">
                  <Image
                    src={`${siteUrl}${item.url}`}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 280px, 45vw"
                    unoptimized
                    className="object-cover"
                  />
                </span>
                <div className="p-3">
                  <p className="truncate text-sm font-medium" title={item.pathname}>
                    {item.pathname}
                  </p>
                  <p className="text-ink-faint mt-0.5 text-xs">{size(item.size)}</p>
                  <div className="mt-2 flex items-center gap-1">
                    <CopyUrl url={item.url} />
                    <form action={deleteMedia}>
                      <input type="hidden" name="id" value={item.id} readOnly />
                      <button type="submit" className="btn btn-ghost btn-sm text-danger">
                        <Trash2 size={13} aria-hidden="true" />
                        <span className="sr-only">Delete {item.pathname}</span>
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-ink-faint mt-4 text-sm">
            Deleting an image here does not remove it from any page still using it — that page
            will show a broken image until its field is changed.
          </p>
        </section>
      ) : null}
    </>
  );
}
