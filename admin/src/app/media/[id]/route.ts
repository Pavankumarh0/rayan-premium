import { db } from "@/lib/db";

/**
 * Serves an image uploaded from the dashboard, from the dashboard itself.
 *
 * The public site serves the same rows at the same path (src/app/media); this
 * copy lets previews here load without depending on the public site's
 * address being configured, or reachable, from the dashboard.
 *
 * Images live in the site's own database (the MediaFile table) rather than a
 * storage service, so this route is what turns a stored row into a picture.
 * An id is a cuid and its row is never edited — a new upload gets a new id —
 * so a response can be cached for a year without ever going stale.
 *
 * next/image fetches from here for its optimised sizes, and those results are
 * cached too, so the database is read once per image, not once per visitor.
 */

const ID = /^[a-z0-9]{20,40}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  if (!ID.test(id)) return new Response("Not found", { status: 404 });

  const file = await db.mediaFile.findUnique({
    where: { id },
    select: { data: true, contentType: true, size: true },
  });
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Length": String(file.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      // Only raster types are accepted on upload, but never let a browser
      // reinterpret stored bytes as something it would execute.
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
