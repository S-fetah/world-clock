"use client";

import { AnimatePresence, motion } from "motion/react";

export function RollingDigit({ char }: { char: string }) {
  if (char === ":" || char === " ") {
    return (
      <span className="inline-block w-[0.26em] -translate-y-[0.06em] select-none text-center">
        {char}
      </span>
    );
  }

  return (
    <span className="relative inline-flex h-[1em] w-[0.56em] justify-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          suppressHydrationWarning
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          className="inline-block leading-none"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
