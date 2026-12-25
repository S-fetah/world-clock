"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "motion/react";
import { useCalmMotion } from "@/hooks/useCalmMotion";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";

const CHAPTERS: Array<{ phase: TimeOfDayPhase; title: string; text: string }> = [
  { phase: "day", title: "Day", text: "The sun is high. Streets are open and colours are true." },
  { phase: "evening", title: "Golden hour", text: "The sun drops low and everything it touches turns warm." },
  { phase: "night", title: "Night", text: "The sky goes dark and the city lights take over." },
];

/** Scroll scrubs one landmark through day, golden hour and night. */
export function ThreeLights({ country }: { country: CountryRecord }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useCalmMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const dusk = useTransform(scrollYProgress, [0.18, 0.45], [0, 150]);
  const night = useTransform(scrollYProgress, [0.55, 0.82], [0, 150]);
  const duskClip = useTransform(dusk, (r) => `circle(${r}% at 78% 100%)`);
  const nightClip = useTransform(night, (r) => `circle(${r}% at 22% 0%)`);
  const zoom = useTransform(scrollYProgress, [0, 1], [1.12, 1]);
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setActive(p < 0.32 ? 0 : p < 0.68 ? 1 : 2);
  });

  const photos = CHAPTERS.map((c) => country.photos?.[c.phase]);
  if (photos.some((p) => !p)) return null;
  const chapter = CHAPTERS[active];

  return (
    <section ref={ref} aria-label={`${country.name} through the day`} className="relative h-[320vh]">
      <div data-phase={chapter.phase} className="sticky top-0 h-[100svh] overflow-hidden text-white">
        <motion.div style={{ scale: reduced ? 1 : zoom }} className="absolute inset-0">
          {photos.map((photo, i) => (
            <motion.div
              key={CHAPTERS[i].phase}
              className="absolute inset-0"
              style={
                reduced
                  ? { opacity: i === active ? 1 : 0 }
                  : { clipPath: i === 1 ? duskClip : i === 2 ? nightClip : "none" }
              }
            >
              <Image src={photo!.url} alt={`${photo!.locationName} at ${CHAPTERS[i].title.toLowerCase()}`} fill sizes="100vw" className="object-cover" />
            </motion.div>
          ))}
        </motion.div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#040816]/90 via-[#040816]/20 to-[#040816]/35" />

        <div className="absolute inset-x-0 bottom-0 px-5 pb-10 sm:px-10">
          <p className="max-w-md text-lg">
            <Link href={`/country/${country.slug}`} className="underline decoration-white/40 underline-offset-4 hover:decoration-white">
              {photos[0]!.locationName}
            </Link>{" "}
            in three lights
          </p>
          <div className="overflow-hidden">
            <motion.h2
              key={chapter.title}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="pb-[0.16em] text-[clamp(3.5rem,14vw,13rem)] font-semibold leading-[0.95] tracking-[-0.045em]"
            >
              {chapter.title}
            </motion.h2>
          </div>
          <p className="max-w-lg text-lg text-white/80">{chapter.text}</p>
          <div className="mt-6 h-px bg-white/25">
            <motion.div style={{ scaleX: bar }} className="h-px origin-left bg-sun" />
          </div>
        </div>
      </div>
    </section>
  );
}
