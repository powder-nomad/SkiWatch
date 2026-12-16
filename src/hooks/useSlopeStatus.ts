import { useEffect, useState } from "react";
import { fetchPlaceStatus, POLL_INTERVAL_MS, type PlaceStatus } from "@/lib/slopecast/status";

/**
 * Live open/closed status for a resort, refreshed every 5 minutes.
 * Status is an extra on top of the slope list, so a failed read leaves it
 * undefined (no badges) and logs the error rather than showing a banner.
 */
export function useSlopeStatus(placeSlug?: string): PlaceStatus | undefined {
  const [status, setStatus] = useState<PlaceStatus | undefined>();

  useEffect(() => {
    setStatus(undefined);
    if (!placeSlug) return;
    const controller = new AbortController();
    const load = () =>
      fetchPlaceStatus(placeSlug, controller.signal)
        .then(setStatus)
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          console.warn(`slope status for ${placeSlug} unavailable`, err);
          setStatus(undefined);
        });
    load();
    const timer = window.setInterval(load, POLL_INTERVAL_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [placeSlug]);

  return status;
}
