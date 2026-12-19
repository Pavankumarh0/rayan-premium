"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { ImageIcon, Upload, X } from "lucide-react";
import { Field } from "@/components/form";
import { uploadImage } from "@/app/actions/upload-image";
import { prepareImage } from "@/lib/prepare-image";

export type ImageOption = { url: string; label: string; group: string };

/**
 * An image field an editor can actually use.
 *
 * It was a bare text input: replacing a photograph meant typing the exact path
 * of a file in the public site's `public/` folder, which nobody outside the
 * repository knows, so in practice the pictures were not replaceable from the
 * dashboard. The path stays editable — a new upload still has to be pasted in
 * — but "Choose" lists every image already on the site so the common case is a
 * click.
 */
export function ImageField({
  name,
  label,
  defaultValue,
  hint,
  error,
  required,
  siteUrl,
  options = [],
  ratioHint,
}: {
  name: string;
  label: string;
  defaultValue: string;
  hint?: string;
  error?: string;
  required?: boolean;
  siteUrl: string;
  options?: ImageOption[];
  /** e.g. "16:9" — shown on the preview so a wrong crop is obvious here. */
  ratioHint?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [broken, setBroken] = useState(false);
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const base = siteUrl.replace(/\/$/, "");
  // Uploaded images are served by the dashboard too, so they preview from
  // here; other root paths are files in the public site's public/ folder.
  const toSrc = (v: string) =>
    v.startsWith("/media/") ? v : v.startsWith("/") ? `${base}${v}` : v;
  const showable = value.startsWith("/") || /^https?:\/\//i.test(value);

  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const matching = q
      ? options.filter(
          (o) => o.label.toLowerCase().includes(q) || o.url.toLowerCase().includes(q),
        )
      : options;
    const out = new Map<string, ImageOption[]>();
    for (const o of matching) {
      const list = out.get(o.group);
      if (list) list.push(o);
      else out.set(o.group, [o]);
    }
    return [...out.entries()];
  }, [options, filter]);

  function choose(url: string) {
    setValue(url);
    setBroken(false);
    setPicking(false);
    setFilter("");
  }

  function upload(file: File) {
    setUploadError(null);
    startUpload(async () => {
      // Shrunk to web size first: a phone photograph straight off the camera
      // is over Vercel's 4.5 MB request limit and far too heavy for a page.
      const body = new FormData();
      body.set("file", await prepareImage(file));
      const result = await uploadImage(body);
      if ("error" in result) setUploadError(result.error);
      else choose(result.url);
      // Cleared so picking the same file again still fires a change event.
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  return (
    <Field label={label} htmlFor={name} hint={hint} error={error} required={required} span>
      <div className="flex items-start gap-3">
        {showable && !broken ? (
          <span
            className="border-line bg-surface-sunken relative block h-16 w-28 shrink-0 overflow-hidden rounded border"
            style={ratioHint === "16:9" ? { aspectRatio: "16 / 9", height: "auto" } : undefined}
          >
            <Image
              src={toSrc(value)}
              alt=""
              fill
              sizes="112px"
              unoptimized
              className="object-cover"
              onError={() => setBroken(true)}
            />
          </span>
        ) : null}

        <input
          id={name}
          name={name}
          type="text"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setBroken(false);
          }}
          placeholder="/images/example.jpg"
          aria-invalid={error ? true : undefined}
          className="input"
        />

        {/* Not a nested form: this field sits inside the record's own form,
            so the file is sent by calling the action directly. */}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
          }}
        />

        <button
          type="button"
          className="btn btn-secondary btn-sm shrink-0"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
        >
          <Upload size={14} aria-hidden="true" />
          {uploading ? "Uploading…" : "Upload"}
        </button>

        {options.length > 0 ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm shrink-0"
            onClick={() => setPicking((p) => !p)}
            aria-expanded={picking}
          >
            <ImageIcon size={14} aria-hidden="true" />
            Choose
          </button>
        ) : null}

        {value ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm shrink-0"
            onClick={() => choose("")}
            aria-label={`Remove ${label}`}
            title="Remove"
          >
            <X size={14} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {ratioHint ? (
        <span className="hint">
          Shown at {ratioHint} on the website. A portrait photograph will be cropped top and
          bottom.
        </span>
      ) : null}

      {uploadError ? (
        <span className="hint text-danger" role="alert">
          {uploadError}
        </span>
      ) : null}

      {showable && broken ? (
        <span className="hint text-danger">
          Nothing loads from that path. Check the spelling, or that the file exists in the public
          site&rsquo;s <code>public/</code> folder.
        </span>
      ) : null}

      {picking ? (
        <div className="border-line bg-surface mt-2 rounded border p-3">
          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter by name…"
            aria-label="Filter images"
            className="input mb-3"
          />

          {groups.length === 0 ? (
            <p className="text-ink-faint text-sm">Nothing matches that.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              {groups.map(([group, items]) => (
                <div key={group} className="mb-4 last:mb-0">
                  <p className="text-ink-faint mb-2 text-xs tracking-wide uppercase">
                    {group} <span className="tabular-nums opacity-70">{items.length}</span>
                  </p>
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {items.map((option) => (
                      <li key={option.url}>
                        <button
                          type="button"
                          onClick={() => choose(option.url)}
                          aria-current={option.url === value ? "true" : undefined}
                          className={
                            option.url === value
                              ? "border-primary block w-full overflow-hidden rounded border-2"
                              : "border-line hover:border-primary block w-full overflow-hidden rounded border"
                          }
                        >
                          <span className="bg-surface-sunken relative block aspect-video">
                            <Image
                              src={toSrc(option.url)}
                              alt=""
                              fill
                              sizes="160px"
                              unoptimized
                              className="object-cover"
                            />
                          </span>
                          <span className="text-ink-faint block truncate px-1 py-1 text-left text-xs">
                            {option.label}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </Field>
  );
}
