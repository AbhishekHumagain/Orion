import { useEffect, useState } from "react";
import { resolveApiUrl } from "@/api/client";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/utils";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

interface AvatarProps {
  name:      string;
  src?:      string;
  size?:     AvatarSize;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  xs: "w-6  h-6  text-2xs",
  sm: "w-8  h-8  text-xs",
  md: "w-9  h-9  text-sm",
  lg: "w-11 h-11 text-base",
  xl: "w-14 h-14 text-lg",
};

// Simple deterministic color based on name
const bgColors = [
  "bg-primary-500",
  "bg-secondary-500",
  "bg-accent-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-teal-500",
];

function getColor(name: string) {
  const idx = name.charCodeAt(0) % bgColors.length;
  return bgColors[idx];
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  // An image that fails to load falls back to initials rather than leaving a broken
  // icon — an avatar can disappear while a page is still showing its URL.
  const [failed, setFailed] = useState(false);

  // A new src deserves a fresh attempt; otherwise one failure would suppress every
  // later image in the same component instance.
  useEffect(() => setFailed(false), [src]);

  const resolved = resolveApiUrl(src);

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={name}
        onError={() => setFailed(true)}
        className={cn("rounded-full object-cover flex-shrink-0", sizeClasses[size], className)}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white flex-shrink-0",
        getColor(name),
        sizeClasses[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
