import * as React from "react";
import { cn } from "@/lib/utils";
import { site } from "@/config/site";

/**
 * Brand mark. Renders a crisp SVG tile with the project monogram.
 * Drop your own artwork in /public and point `site.logo.src` at it
 * (see config/site.ts) to replace the mark entirely.
 */
export function BrandMark({ className }: { className?: string }) {
  if (site.logo.src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- logo files don't need optimization
      <img
        src={site.logo.src}
        alt={`${site.name} logo`}
        className={cn("size-8 shrink-0 object-contain", className)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <defs>
        <linearGradient id="brand-mark-bg" x1="0" y1="0" x2="32" y2="32">
          <stop offset="0%" stopColor="#E96A37" />
          <stop offset="55%" stopColor="#C73F12" />
          <stop offset="100%" stopColor="#9A2F0E" />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8.5"
        fill="url(#brand-mark-bg)"
      />
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8.5"
        fill="none"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1"
      />
      <text
        x="16"
        y="22"
        textAnchor="middle"
        fontFamily="var(--font-fraunces), Georgia, serif"
        fontWeight="600"
        fontSize="17"
        fill="rgba(255,255,255,0.96)"
      >
        {site.logo.monogram}
      </text>
      <circle cx="23" cy="9" r="1.6" fill="rgba(255,255,255,0.9)" />
    </svg>
  );
}

export function Brand({
  variant = "full",
  className,
  markClassName,
}: {
  variant?: "mark" | "wordmark" | "full";
  className?: string;
  markClassName?: string;
}) {
  if (variant === "mark") {
    return <BrandMark className={markClassName} />;
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className={markClassName} />
      {variant === "full" && (
        <span className="flex flex-col leading-none">
          <span className="font-heading text-[1.05rem] font-semibold tracking-tight text-foreground">
            {site.name}
          </span>
          <span className="mt-0.5 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {site.tagline}
          </span>
        </span>
      )}
    </span>
  );
}
