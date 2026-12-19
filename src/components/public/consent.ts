"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's cookie choice for analytics and advertising tags.
 *
 *   "granted"  load the Meta Pixel, Google Analytics and Tag Manager
 *   "denied"   load none of them, and send nothing
 *   "unset"    no choice yet: show the banner, load nothing
 *   "pending"  server render and hydration, before storage can be read
 *
 * Stored in localStorage, not a cookie, because nothing on the server needs
 * it, and a choice the site would have to send on every request is itself the
 * kind of thing the banner is asking about. A choice expires after
 * CHOICE_MAX_AGE_MS, so a visitor is asked again from time to time rather
 * than held to a click from years ago.
 */
export type Consent = "granted" | "denied" | "unset" | "pending";

const STORAGE_KEY = "rpm-consent";
const CHANGE_EVENT = "rpm-consent-change";
const REOPEN_EVENT = "rpm-consent-reopen";
const CHOICE_MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;

/** Used only when localStorage refuses writes. */
let memoryChoice: "granted" | "denied" | null = null;

export function readConsent(): Consent {
  if (typeof window === "undefined") return "pending";
  if (memoryChoice) return memoryChoice;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return "unset";
    const parsed = JSON.parse(raw) as { value?: unknown; at?: unknown };
    if (parsed.value !== "granted" && parsed.value !== "denied") return "unset";
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > CHOICE_MAX_AGE_MS) {
      return "unset";
    }
    return parsed.value;
  } catch {
    // Storage blocked (some private modes) or a corrupted value: ask again.
    return "unset";
  }
}

export function saveConsent(value: "granted" | "denied") {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ value, at: Date.now() }));
    memoryChoice = null;
  } catch {
    // Storage blocked: the choice still holds for this page view.
    memoryChoice = value;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function snapshot(): Consent {
  return readConsent();
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  // Another tab made a choice.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * The current choice, hydration-safe: the server and the first client render
 * both see "pending", so nothing tag-related is in the server HTML and there
 * is no mismatch; the stored value takes over on the next render.
 */
export function useConsent(): Consent {
  return useSyncExternalStore(subscribe, snapshot, () => "pending");
}

/** Asks the banner to show again, from the footer's "Cookie settings". */
export function reopenConsent() {
  window.dispatchEvent(new Event(REOPEN_EVENT));
}

export function onReopenConsent(handler: () => void) {
  window.addEventListener(REOPEN_EVENT, handler);
  return () => window.removeEventListener(REOPEN_EVENT, handler);
}
