"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { storeImage } from "@/lib/media";

/**
 * Uploads one image and returns its address, for the Upload button that sits
 * on every image field.
 *
 * Separate from the media library's own action because that one returns a
 * FormState to render a message, whereas a field needs the URL itself so it
 * can drop it straight into the input. The field is inside a larger form, so
 * this is called directly rather than through a nested form, which HTML does
 * not allow.
 */
export async function uploadImage(
  formData: FormData,
): Promise<{ url: string } | { error: string }> {
  await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "Choose an image to upload." };

  const result = await storeImage(file);

  // A new upload belongs in the library listing too, not only on this record.
  if ("url" in result) revalidatePath("/media");

  return result;
}
