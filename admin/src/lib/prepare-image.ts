/**
 * Shrinks a photograph to web size in the browser, before it is uploaded.
 *
 * Images are stored in the site's database, and a phone photograph is 5–12 MB.
 * Sent as-is it would fail anyway — Vercel rejects request bodies over 4.5 MB
 * — and stored as-is it would make every page that shows it slow. The website
 * never displays anything wider than about 2000 pixels, so that is the size
 * kept. A typical result is 200–500 KB.
 *
 * Runs in the browser only. Anything it cannot handle is returned unchanged
 * and the server's own checks give the editor a clear message.
 */

const MAX_EDGE = 2000;
const QUALITY = 0.82;
/** Under this, an image already at web size is sent untouched. */
const SMALL_ENOUGH = 600 * 1024;

const RESIZABLE = /^image\/(jpeg|png|webp|avif)$/;

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

export async function prepareImage(file: File): Promise<File> {
  if (!RESIZABLE.test(file.type)) return file;

  let bitmap: ImageBitmap;
  try {
    // Honours the camera's rotation flag, so a portrait phone photo is not
    // stored on its side.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= SMALL_ENOUGH) {
    bitmap.close();
    return file;
  }

  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }

  context.drawImage(bitmap, 0, 0, width, height);
  let blob = await toBlob(canvas, "image/webp");

  // A browser without WebP encoding hands back a PNG instead, which would be
  // larger than the original. JPEG has no transparency, so paint white first
  // rather than letting a transparent area turn black.
  if (!blob || blob.type !== "image/webp") {
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    blob = await toBlob(canvas, "image/jpeg");
  }
  bitmap.close();

  // Never send something bigger than what the editor chose.
  if (!blob || blob.size >= file.size) return file;

  const base = file.name.replace(/\.[^.]+$/, "") || "image";
  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${base}.${extension}`, { type: blob.type });
}
