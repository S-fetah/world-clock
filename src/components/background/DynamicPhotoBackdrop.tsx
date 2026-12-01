"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { resolveCuratedPhoto, type ResolvedPhoto } from "@/lib/imageResolver";
import type { CountryRecord, TimeOfDayPhase } from "@/types/country";

interface DynamicPhotoBackdropProps {
  country: CountryRecord;
  phase: TimeOfDayPhase;
  place?: string;
  initialPhoto?: ResolvedPhoto;
  priority?: boolean;
  kenBurns?: boolean;
  animateReveal?: boolean;
  sizes?: string;
  className?: string;
  imageClassName?: string;
  onPhotoResolved?: (photo: ResolvedPhoto) => void;
  onLoadingChange?: (loading: boolean) => void;
}

export function DynamicPhotoBackdrop({
  country,
  phase,
  place,
  initialPhoto,
  priority = false,
  kenBurns = false,
  animateReveal = false,
  sizes = "100vw",
  className = "",
  imageClassName = "",
  onPhotoResolved,
  onLoadingChange,
}: DynamicPhotoBackdropProps) {
  const cleanPlace = place?.trim() || undefined;

  const curated = useMemo(
    () => (cleanPlace ? null : resolveCuratedPhoto(country, phase)),
    [country, phase, cleanPlace]
  );

  const [fetched, setFetched] = useState<{
    key: string;
    photo: ResolvedPhoto;
  } | null>(null);

  const [loadedUrl, setLoadedUrl] = useState<string | null>(
    () => initialPhoto?.variant?.url ?? null
  );

  const fetchKey = `${country.slug}:${cleanPlace ?? ""}:${phase}`;
  const lastNotifiedUrlRef = useRef<string | null>(
    initialPhoto?.variant?.url ?? null
  );

  const notifyOnce = (photo: ResolvedPhoto) => {
    if (lastNotifiedUrlRef.current !== photo.variant.url) {
      lastNotifiedUrlRef.current = photo.variant.url;
      onPhotoResolved?.(photo);
    }
  };

  useEffect(() => {
    if (curated) {
      onLoadingChange?.(false);
      notifyOnce(curated);
      return;
    }

    if (!cleanPlace && initialPhoto && initialPhoto.actualPhase === phase) {
      onLoadingChange?.(false);
      notifyOnce(initialPhoto);
      return;
    }

    let cancelled = false;
    onLoadingChange?.(true);

    const params = new URLSearchParams({
      country: country.name,
      capital: country.capital,
      phase,
    });
    if (cleanPlace) {
      params.set("place", cleanPlace);
    }

    fetch(`/api/country-image?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ResolvedPhoto | null) => {
        if (!cancelled) {
          onLoadingChange?.(false);
          if (data?.variant?.url) {
            setFetched({ key: fetchKey, photo: data });
            notifyOnce(data);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          onLoadingChange?.(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country.slug, country.name, country.capital, phase, cleanPlace, curated, initialPhoto, fetchKey]);

  const activePhoto =
    curated ?? (fetched?.key === fetchKey ? fetched.photo : initialPhoto);
  const needsGrade = activePhoto?.needsAtmosphericGrade ?? false;
  const activeUrl = activePhoto?.variant?.url ?? "";
  const isImageReady = !animateReveal || loadedUrl === activeUrl || activeUrl === initialPhoto?.variant?.url;

  const gradeFilterClass =
    needsGrade && phase === "night"
      ? "brightness-[0.55] contrast-[1.1] saturate-[0.85]"
      : "";

  const imageElement = activeUrl ? (
    <Image
      src={activeUrl}
      alt={`${activePhoto?.variant?.locationName ?? country.name}, ${country.name}`}
      fill
      priority={priority}
      sizes={sizes}
      onLoad={() => setLoadedUrl(activeUrl)}
      style={{
        objectPosition: activePhoto?.variant?.objectPosition ?? "center center",
      }}
      className={`object-cover ${
        kenBurns ? "animate-ken-burns" : ""
      } ${gradeFilterClass} ${imageClassName}`}
    />
  ) : null;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-[#08090C] ${className}`}
    >
      {animateReveal && activeUrl ? (
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={activeUrl}
            initial={{ opacity: 0, y: -16, scale: 1.035 }}
            animate={{
              opacity: isImageReady ? 1 : 0,
              y: isImageReady ? 0 : -16,
              scale: isImageReady ? 1 : 1.035,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 will-change-transform"
          >
            {imageElement}
          </motion.div>
        </AnimatePresence>
      ) : (
        imageElement
      )}

      {/* Tier-3 Atmospheric Color Grade Overlay */}
      {needsGrade && phase === "evening" ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-amber-700/20 via-rose-900/25 to-indigo-950/45 mix-blend-multiply"
        />
      ) : null}

      {needsGrade && phase === "night" ? (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.25) 0%, rgba(10, 14, 35, 0.65) 100%)",
          }}
        />
      ) : null}

      {/* Editorial Scrim Overlay for WCAG AA contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(0, 0, 0, 0.38) 0%, rgba(0, 0, 0, 0.18) 55%, rgba(0, 0, 0, 0.55) 100%)",
        }}
      />
    </div>
  );
}
