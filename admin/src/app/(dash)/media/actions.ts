"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteImage } from "@/lib/media";

/**
 * Media library actions. Uploading lives in app/actions/upload-image.ts, which
 * the media page and every image field share.
 */
export async function deleteMedia(formData: FormData): Promise<void> {
  await requireUser();

  const id = formData.get("id");
  if (typeof id !== "string" || id.length === 0) return;

  await deleteImage(id);
  revalidatePath("/media");
}
