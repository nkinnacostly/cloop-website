"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  type Consent,
  OPEN_CHOICES_EVENT,
  clearGoogleCookies,
  isGtagLoaded,
  loadGtag,
  readConsent,
  subscribeConsent,
  writeConsent,
} from "@/lib/analytics";

// Accept and Reject look exactly alike, so neither answer is nudged.
const buttonClass =
  "rounded-full border border-cream-200/20 bg-cream-100/5 px-5 py-2.5 text-sm font-medium text-cream-50 transition-colors hover:border-cream-200/35 hover:bg-cream-100/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400";

const STATUS: Record<Consent, string> = {
  granted: "You accepted analytics cookies on this browser.",
  denied: "You rejected analytics cookies on this browser.",
};

/**
 * Asks once whether Google Analytics may run, and loads it only on a yes.
 * The footer's "Cookie settings" brings the question back, so a yes can be
 * taken back as easily as it was given.
 */
export function Analytics({ measurementId }: { measurementId: string }) {
  // undefined on the server and while hydrating: nothing to show yet.
  const consent = useSyncExternalStore(
    subscribeConsent,
    readConsent,
    () => undefined
  );
  const [reopened, setReopened] = useState(false);
  const banner = useRef<HTMLElement>(null);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CHOICES_EVENT, open);
    return () => window.removeEventListener(OPEN_CHOICES_EVENT, open);
  }, []);

  useEffect(() => {
    if (reopened) banner.current?.focus();
  }, [reopened]);

  useEffect(() => {
    if (consent === undefined) return;
    if (consent === "granted") {
      loadGtag(measurementId);
      return;
    }
    clearGoogleCookies(measurementId);
    // gtag.js cannot be taken off a page, so start afresh without it.
    if (isGtagLoaded()) window.location.reload();
  }, [consent, measurementId]);

  if (consent === undefined || (consent !== null && !reopened)) return null;

  function choose(answer: Consent) {
    writeConsent(answer);
    setReopened(false);
  }

  return (
    <section
      ref={banner}
      tabIndex={-1}
      aria-labelledby="cookie-banner-heading"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl border border-cream-200/15 bg-ink-950/95 p-5 shadow-lift backdrop-blur-md focus:outline-none sm:p-6"
    >
      <h2
        id="cookie-banner-heading"
        className="text-sm font-semibold text-cream-50"
      >
        Analytics cookies
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-cream-100/80">
        We would like to use Google Analytics cookies to see which pages people
        visit, so we can improve the site. If you accept, Google in the United
        States receives the pages you open, how far you scroll, the links you
        click and basic details about your device. It never receives what you
        type into our contact form.
      </p>
      {consent ? (
        <p className="mt-2 text-sm text-cream-100/55">{STATUS[consent]}</p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={buttonClass}
          onClick={() => choose("granted")}
        >
          Accept analytics cookies
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => choose("denied")}
        >
          Reject analytics cookies
        </button>
      </div>
    </section>
  );
}
