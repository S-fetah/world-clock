"use client";

import { RollingDigit } from "./RollingDigit";

interface LiveClockProps {
  /** "HH:MM" or "HH:MM:SS"; seconds render small beside the minutes. */
  timeString: string;
  dayPeriod?: string | null;
  className?: string;
}

export function LiveClock({ timeString, dayPeriod, className = "" }: LiveClockProps) {
  const [hours, minutes, seconds] = timeString.split(":");
  const chars = `${hours}:${minutes ?? "--"}`.split("");

  return (
    <div
      suppressHydrationWarning
      className={`flex items-end font-display font-extralight leading-none tracking-[-0.02em] tabular-nums ${className}`}
    >
      {/* Screen readers get one plain value instead of rolling glyphs. */}
      <span className="sr-only" suppressHydrationWarning>
        {`${hours}:${minutes} ${dayPeriod ?? ""}`}
      </span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, idx) => (
          <RollingDigit key={`${idx}-${chars.length}`} char={char} />
        ))}
      </span>
      <span aria-hidden="true" className="mb-[0.1em] ml-[0.08em] flex flex-col text-[0.16em] tracking-normal">
        {dayPeriod ? <span suppressHydrationWarning>{dayPeriod}</span> : null}
        {seconds ? (
          <span suppressHydrationWarning className="inline-flex text-sun">
            {seconds.split("").map((char, idx) => (
              <RollingDigit key={idx} char={char} />
            ))}
          </span>
        ) : null}
      </span>
    </div>
  );
}
