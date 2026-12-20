"use client";

import { useEffect, useState } from "react";

const CURRENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "";
const CHECK_INTERVAL_MS = 60_000;

export function UpdateNotice() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "development" || !CURRENT_VERSION) return;

    let cancelled = false;

    async function checkVersion() {
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { version?: unknown };
        if (
          !cancelled &&
          typeof data.version === "string" &&
          data.version.length > 0 &&
          data.version !== CURRENT_VERSION
        ) {
          setUpdateAvailable(true);
        }
      } catch {
        // Stay silent when the check fails
      }
    }

    const timer = window.setInterval(checkVersion, CHECK_INTERVAL_MS);

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        void checkVersion();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  if (!updateAvailable || dismissed) return null;

  return (
    <div className="update-notice animate-in" role="status" aria-live="polite">
      <span>A new version of Sleigh List is available.</span>
      <button
        type="button"
        className="btn primary small"
        onClick={() => window.location.reload()}
      >
        Refresh
      </button>
      <button
        type="button"
        className="btn ghost small"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss update notice"
      >
        ✕
      </button>
    </div>
  );
}
