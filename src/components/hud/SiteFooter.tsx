"use client";

import { useSyncExternalStore } from "react";
import { ArrowUp } from "lucide-react";
import { useClockPreferences } from "@/context/ClockPreferencesContext";

const subscribeSecond = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
const getSecond = () => Math.floor(Date.now() / 1000);

export function SiteFooter() {
  const { hour12 } = useClockPreferences();
  const second = useSyncExternalStore(subscribeSecond, getSecond, () => 0);
  const yourTime = second
    ? new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12 }).format(second * 1000)
    : "--:--:--";

  return (
    <footer className="overflow-hidden border-t border-line pt-14">
      <div className="flex flex-wrap items-end justify-between gap-6 px-5 sm:px-10">
        <div>
          <p className="text-muted">Your time</p>
          <p className="font-display text-5xl font-extralight tabular-nums sm:text-7xl">{yourTime}</p>
        </div>
        <p className="max-w-xs text-muted">Photography from Unsplash contributors, city data from GeoNames (CC BY 4.0). Sun positions are calculated on your device.</p>
        <a href="#top" className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 font-medium transition-colors hover:bg-ink hover:text-canvas">
          Back to top <ArrowUp className="h-4 w-4" />
        </a>
      </div>
      <p aria-hidden="true" className="mt-10 -mb-[0.14em] select-none text-center font-display text-[29vw] font-bold leading-none tracking-[-0.06em]">
        Horizon
      </p>
    </footer>
  );
}
