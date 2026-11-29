"use client";

import { useEffect, useState } from "react";

// Starts as null so the server render and the first client render match; reading the clock during render would also fail the Cache Components prerender.
export function useNow(intervalMs: number) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    function tick() {
      setNow(Date.now());
    }
    tick();
    const timer = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return now;
}
