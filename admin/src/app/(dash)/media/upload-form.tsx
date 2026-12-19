"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Upload } from "lucide-react";
import { uploadImage } from "@/app/actions/upload-image";
import { prepareImage } from "@/lib/prepare-image";

/**
 * Uploading straight into the media library.
 *
 * Goes through the same browser-side resize and the same action as the
 * Upload button on every image field, so a photograph uploaded here and one
 * uploaded on a record end up identical.
 */
export function UploadForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function upload(file: File) {
    setMessage(null);
    start(async () => {
      const prepared = await prepareImage(file);
      const body = new FormData();
      body.set("file", prepared);
      const result = await uploadImage(body);

      if ("error" in result) {
        setMessage({ ok: false, text: result.error });
      } else {
        const kb = Math.round(prepared.size / 1024);
        setMessage({ ok: true, text: `Uploaded (${kb} KB). Its address is ${result.url}` });
        router.refresh();
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  return (
    <div>
      <label htmlFor="media-file" className="label">
        Image
      </label>
      <input
        ref={fileRef}
        id="media-file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="input"
        disabled={pending}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload(file);
        }}
      />
      <span className="hint">
        JPEG, PNG, WebP or AVIF. Large photographs are resized to web size automatically — send
        the original, there is no need to shrink it first.
      </span>

      {pending ? (
        <p className="text-ink-muted mt-2 text-sm">
          <Upload size={13} aria-hidden="true" className="mr-1 inline" />
          Resizing and uploading…
        </p>
      ) : null}

      {message ? (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-2 flex items-start gap-1.5 text-sm ${message.ok ? "text-success" : "text-danger"}`}
        >
          {message.ok ? (
            <CheckCircle2 size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          ) : (
            <AlertCircle size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          )}
          <span className="break-all">{message.text}</span>
        </p>
      ) : null}
    </div>
  );
}
