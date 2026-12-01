"use client";

import { AnimatePresence, motion } from "motion/react";

interface RollingDigitProps {
  char: string;
}

export function RollingDigit({ char }: RollingDigitProps) {
  if (char === ":" || char === " ") {
    return (
      <span className="inline-block select-none px-[0.02em] opacity-85">
        {char}
      </span>
    );
  }

  return (
    <span className="relative inline-flex h-[1.08em] w-[0.62em] items-center justify-center overflow-hidden tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          suppressHydrationWarning
          initial={{ y: "40%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-40%", opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block will-change-transform"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
