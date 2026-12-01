"use client";

import { RollingDigit } from "./RollingDigit";

interface LiveClockProps {
  timeString: string;
  dayPeriod?: string | null;
  className?: string;
  periodClassName?: string;
}

export function LiveClock({
  timeString,
  dayPeriod,
  className = "",
  periodClassName = "",
}: LiveClockProps) {
  const chars = timeString.split("");

  return (
    <div
      suppressHydrationWarning
      className={`inline-flex items-baseline justify-center font-extralight tracking-tight text-white tabular-nums drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] ${className}`}
    >
      <span className="inline-flex items-center">
        {chars.map((char, idx) => (
          <RollingDigit key={`${idx}-${chars.length}`} char={char} />
        ))}
      </span>
      {dayPeriod ? (
        <span
          className={`ml-3 font-light uppercase tracking-[0.2em] text-white/75 ${periodClassName}`}
        >
          {dayPeriod}
        </span>
      ) : null}
    </div>
  );
}
