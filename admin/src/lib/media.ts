import "server-only";

import { db } from "@/lib/db";

/**
 * Uploaded images, stored in the site's own database.
 *
 * The client asked to keep everything in the existing database rather than
 * add a storage service. The public site serves each file from /media/<id>.
 *
 * Writing into `public/` was never an option: on serverless the filesystem is
 * read-only and per-instance, so a file written during one request is gone by
 * the next and was never visible to any other instance.
 *
 * Separate from the upload and delete actions because a `"use server"` module
 * may only export async functions.
 */

export type MediaItem = {
  id: string;
  /** The address to save on a record; a path on the public site. */
  url: string;
  pathname: string;
  size: number;
  uploadedAt: Date;
};

export function mediaUrl(id: string): string {
  return `/media/${id}`;
}

/** Always available: the database is the store, so there is nothing to set up. */
export function isMediaConfigured(): boolean {
  return true;
}

export async function listMedia(): Promise<MediaItem[]> {
  // Never select `data` for a listing: that would pull every image's bytes
  // just to draw thumbnails, which load from the public URL anyway.
  const rows = await db.mediaFile.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { id: true, filename: true, size: true, createdAt: true },
  });
  return rows.map((r) => ({
    id: r.id,
    url: mediaUrl(r.id),
    pathname: r.filename,
    size: r.size,
    uploadedAt: r.createdAt,
  }));
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

/**
 * The ceiling on what reaches the server. The browser shrinks photographs to
 * the web size first, so a real upload is usually a few hundred kilobytes;
 * this only stops something unreasonable. It also has to stay under Vercel's
 * 4.5 MB request limit and the action body limit in next.config.ts.
 */
export const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;

/**
 * SVG is deliberately absent. Served from the site's own domain it can carry
 * script, and photographs are what this is for.
 */
export const ALLOWED_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export type StoreResult = { url: string } | { error: string };

/**
 * Validates and stores one image, returning the address to save on a record.
 *
 * Shared by the media library and by the upload button on every image field,
 * so both enforce the same limits.
 */
export async function storeImage(file: File): Promise<StoreResult> {
  if (file.size === 0) return { error: "That file is empty." };

  if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
    return {
      error: `${file.type || "That file"} cannot be used here. Use a JPEG, PNG, WebP or AVIF photograph.`,
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    return {
      error: `That image is still ${mb} MB after resizing, over the 3.5 MB limit. Try a smaller photograph.`,
    };
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const row = await db.mediaFile.create({
      data: {
        filename: file.name.slice(0, 200) || "image",
        contentType: file.type,
        size: bytes.byteLength,
        data: bytes,
      },
      select: { id: true },
    });
    return { url: mediaUrl(row.id) };
  } catch (error) {
    const detail =
      error instanceof Error ? (error.message.split(/\r?\n/)[0] ?? error.message) : "Unknown error";
    return { error: `Upload failed: ${detail}` };
  }
}

export async function deleteImage(id: string): Promise<void> {
  await db.mediaFile.deleteMany({ where: { id } });
}
