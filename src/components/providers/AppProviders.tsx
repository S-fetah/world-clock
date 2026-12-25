"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { MotionConfig } from "motion/react";
import { ClockPreferencesProvider } from "@/context/ClockPreferencesContext";
import { SearchModal } from "@/components/hud/SearchModal";

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: true });
    return () => lenis.destroy();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ClockPreferencesProvider>
        {children}
        <SearchModal />
      </ClockPreferencesProvider>
    </MotionConfig>
  );
}
