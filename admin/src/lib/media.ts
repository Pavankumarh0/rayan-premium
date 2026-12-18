import "server-only";

import { list, put } from "@vercel/blob";

/**
 * Reads of the media store.
 *
 * Separate from the upload and delete actions because a `"use server"` module
 * may only export async functions — a synchronous `isConfigured` in there
 * fails the build, and a type export would be erased before it could help.
 * The same trap caught `initialEnquiryState` earlier in this project.
 */

export type MediaItem = {
  url: string;
  pathname: string;
  size: number;
  uploadedAt: Date;
};

/** Blob is configured by the presence of its token; nothing else to check. */
export function isMediaConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function listMedia(): Promise<MediaItem[]> {
  if (!isMediaConfigured()) return [];

  const { blobs } = await list({ limit: 200 });
  return blobs
    .map((b) => ({
      url: b.url,
      pathname: b.pathname,
      size: b.size,
      uploadedAt: b.uploadedAt,
    }))
    .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export const ALLOWED_UPLOAD_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
];

export type StoreResult = { url: string } | { error: string };

/**
 * Validates and stores one image, returning the address to save on a record.
 *
 * Shared by the media library and by the upload button on every image field,
 * so both enforce the same limits and neither can drift into accepting
 * something the website cannot serve.
 *
 * Writing into `public/` is not an option: on serverless the filesystem is
 * read-only and per-instance, so a file written during one request is gone by
 * the next and was never visible to any other instance. Object storage is the
 * only thing that works.
 */
export async function storeImage(file: File): Promise<StoreResult> {
  if (!isMediaConfigured()) {
    return {
      error:
        "Image uploads are not set up yet. Create a Vercel Blob store and add its BLOB_READ_WRITE_TOKEN to this dashboard, then this button will work.",
    };
  }

  if (file.size === 0) return { error: "That file is empty." };

  if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
    return {
      error: `${file.type || "That file"} cannot be used on the website. Use a JPEG, PNG, WebP, AVIF or SVG.`,
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = (file.size / 1024 / 1024).toFixed(1);
    return {
      error: `That image is ${mb} MB, over the 8 MB limit. Resize it first \u2014 anything much above 1 MB slows the page down anyway.`,
    };
  }

  try {
    // `addRandomSuffix` keeps two files of the same name from overwriting each
    // other, which would otherwise silently replace a photograph already in
    // use somewhere on the site.
    const blob = await put(file.name, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
    });
    return { url: blob.url };
  } catch (error) {
    const detail =
      error instanceof Error ? (error.message.split(/\r?\n/)[0] ?? error.message) : "Unknown error";
    return { error: `Upload failed: ${detail}` };
  }
}
