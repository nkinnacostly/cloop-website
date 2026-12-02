"use client";

import { openCookieChoices } from "@/lib/analytics";

/** Brings back the analytics question, to change the answer. */
export function CookieChoicesButton() {
  return (
    <button
      type="button"
      onClick={openCookieChoices}
      className="transition-colors hover:text-ember-400"
    >
      Cookie settings
    </button>
  );
}
