"use client";

import { Heart } from "lucide-react";
import { motion } from "motion/react";
import { useFavorites } from "@/hooks/useFavorites";

interface FavoriteButtonProps {
  slug: string;
  countryName?: string;
  variant?: "icon" | "pill";
  className?: string;
  onToggle?: (saved: boolean) => void;
}

export function FavoriteButton({
  slug,
  countryName,
  variant = "icon",
  className = "",
  onToggle,
}: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite, hydrated } = useFavorites();
  const saved = hydrated && isFavorite(slug);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const nextSaved = toggleFavorite(slug);
    onToggle?.(nextSaved);
  };

  if (variant === "pill") {
    return (
      <motion.button
        type="button"
        onClick={handleClick}
        whileTap={{ scale: 0.92 }}
        aria-label={saved ? `Remove ${countryName ?? slug} from saved` : `Save ${countryName ?? slug} to landing`}
        className={`glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors hover:bg-white/25 ${className}`}
      >
        <motion.span
          animate={{ scale: saved ? [1, 1.25, 1] : 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex"
        >
          <Heart
            className={`h-3.5 w-3.5 transition-colors ${
              saved ? "fill-rose-400 text-rose-400" : "text-white/85"
            }`}
            strokeWidth={1.5}
          />
        </motion.span>
        <span>{saved ? "Saved" : "Save place"}</span>
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      whileTap={{ scale: 0.85 }}
      aria-label={saved ? `Remove ${countryName ?? slug} from saved` : `Save ${countryName ?? slug}`}
      className={`glass inline-flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-white/25 ${
        saved ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      } ${className}`}
    >
      <motion.span
        animate={{ scale: saved ? [1, 1.3, 1] : 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="inline-flex"
      >
        <Heart
          className={`h-4 w-4 transition-colors ${
            saved ? "fill-rose-400 text-rose-400" : "text-white/90"
          }`}
          strokeWidth={1.5}
        />
      </motion.span>
    </motion.button>
  );
}
