"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, FileDown, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { BROCHURES } from "@/lib/brochures";

/**
 * "Brochure" button beside the WhatsApp button, opening a small menu of the
 * two PDFs. Each opens in a new tab, where a phone shows it in its viewer
 * and a desktop can save it.
 */
export function BrochureMenu({ buttonClassName }: { buttonClassName: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className={cn("btn", buttonClassName)}
      >
        <FileDown size={16} strokeWidth={1.75} aria-hidden="true" />
        Brochure
        <ChevronDown
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
      </button>

      <ul
        id={menuId}
        hidden={!open}
        className="bg-paper border-mist-line absolute top-full left-0 z-40 mt-2 w-64 rounded-md border p-1.5 text-left shadow-[0_26px_60px_-28px_rgb(11_74_36/0.45)]"
      >
        {BROCHURES.map((file) => (
          <li key={file.href}>
            <a
              href={file.href}
              target="_blank"
              rel="noopener"
              onClick={() => setOpen(false)}
              className="hover:bg-mist flex items-start gap-3 rounded-xs px-3 py-2.5 transition-colors"
            >
              <FileText size={18} strokeWidth={1.75} aria-hidden="true" className="text-brand mt-0.5 shrink-0" />
              <span>
                <span className="text-on-light text-small block">{file.label}</span>
                <span className="text-on-light-faint text-micro block">{file.detail}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
