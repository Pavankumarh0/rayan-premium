"use server";

import { revalidatePath } from "next/cache";
import { del } from "@vercel/blob";
import { requireUser } from "@/lib/auth";
import { isMediaConfigured, storeImage } from "@/lib/media";
import { fail, ok, type FormState } from "@/lib/form-state";

/**
 * Image uploads, stored in Vercel Blob.
 *
 * Writing into `public/` is not an option: on serverless the filesystem is
 * read-only and per-instance, so a file written during one request is gone by
 * the next and was never visible to any other instance. Object storage is the
 * only thing that actually works, and Blob is the one already available where
 * this is deployed.
 */

export async function uploadMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return fail("Choose an image to upload.");
  }

  // Validation and the write itself live in lib/media so this and the upload
  // button on every image field cannot drift apart on what they accept.
  const result = await storeImage(file);
  if ("error" in result) return fail(result.error);

  revalidatePath("/media");
  return ok(`Uploaded. Its address is ${result.url}`);
}

export async function deleteMedia(formData: FormData): Promise<void> {
  await requireUser();
  if (!isMediaConfigured()) return;

  const url = formData.get("url");
  if (typeof url !== "string" || url.length === 0) return;

  await del(url);
  revalidatePath("/media");
}
