/**
 * Google Analytics, loaded only after a visitor says yes (NDPA 2023: consent
 * first, and withdrawable as easily as given). Nothing from Google is on the
 * page until then.
 *
 * The stream's Google tag (GTM-MDFTXSZ9) ignores on-page configuration, so the
 * settings that matter live on the tag itself, published 2 Dec 2026 and to be
 * kept: user-provided data off; Google signals and ad personalisation off;
 * cookies kept 13 months. Its automatic events stay on, because client-side
 * navigations are counted as page views through browser history events.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type Consent = "granted" | "denied";

const CONSENT_KEY = "cloop_analytics_consent";

/** Fired on `window` whenever this tab changes the answer. */
const CONSENT_EVENT = "cloop:analytics-consent";

/** Fired on `window` to show the choice again (the footer's "Cookie settings"). */
export const OPEN_CHOICES_EVENT = "cloop:cookie-choices";

/** Google's cookies last 13 months from the last visit, not its default two years. */
const COOKIE_SECONDS = 60 * 60 * 24 * 395;

/** The answer for this page if the browser's storage is blocked. */
let unsaved: Consent | null = null;

export function readConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    if (value === "granted" || value === "denied") return value;
  } catch {
    // Storage blocked: fall back to this page's answer.
  }
  return unsaved;
}

export function writeConsent(consent: Consent): void {
  unsaved = consent;
  try {
    window.localStorage.setItem(CONSENT_KEY, consent);
  } catch {
    // Storage blocked: the answer holds for this page only.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** For useSyncExternalStore: this tab's changes, and other tabs' through storage. */
export function subscribeConsent(onChange: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function openCookieChoices(): void {
  window.dispatchEvent(new Event(OPEN_CHOICES_EVENT));
}

let loaded = false;

/** Whether gtag.js was put on this document. It cannot be taken off again. */
export function isGtagLoaded(): boolean {
  return loaded;
}

/** Puts gtag.js on the page once. */
export function loadGtag(measurementId: string): void {
  if (loaded) return;
  loaded = true;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // gtag.js reads only the Arguments object it is called with, never an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: COOKIE_SECONDS,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

/**
 * Removes Google Analytics' cookies (`_ga`, and `_ga_` plus the stream's ID).
 * Google sets them on the widest domain it can, so each domain from the
 * page's host upwards is tried.
 */
export function clearGoogleCookies(measurementId: string): void {
  const names = ["_ga", `_ga_${measurementId.replace(/^G-/, "")}`];
  const labels = window.location.hostname.split(".");
  const domains = [""];
  for (let start = 0; start < labels.length - 1; start++) {
    domains.push(labels.slice(start).join("."));
  }
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}`;
    }
  }
}
