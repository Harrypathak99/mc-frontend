/**
 * Theme colors for the app's primary accent.
 *
 * The primary color drives buttons, links, focus rings, active tabs,
 * checkboxes, and sidebar highlights. Override it with
 * NEXT_PUBLIC_PRIMARY_COLOR in .env.local — any CSS color is accepted
 * (hex, oklch, rgb, named). Hex values also get an automatically picked
 * readable foreground (ink or paper). Leave it empty for the default ember.
 */

const DEFAULT_PRIMARY = "oklch(0.565 0.165 42)"; // original ember

const INK = "oklch(0.235 0.014 55)";
const PAPER = "oklch(0.99 0.005 85)";

function hexToRgb(value: string): { r: number; g: number; b: number } | null {
  const hex = value.trim().replace(/^#/, "");
  const full =
    hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const int = parseInt(full, 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }) {
  const [rl, gl, bl] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

/** Picks ink (dark) or paper (light) text that stays readable on the color. */
function foregroundFor(primary: string): string {
  const rgb = hexToRgb(primary);
  if (!rgb) return PAPER;
  return relativeLuminance(rgb) > 0.45 ? INK : PAPER;
}

const primary = process.env.NEXT_PUBLIC_PRIMARY_COLOR?.trim() || DEFAULT_PRIMARY;
const primaryForeground = foregroundFor(primary);

/**
 * CSS variables applied on the <html> element. They override the static
 * values in globals.css so every component picks up the env color.
 */
export const themeVars = {
  "--primary": primary,
  "--primary-foreground": primaryForeground,
  "--ring": primary,
  "--sidebar-primary": primary,
  "--sidebar-ring": primary,
  "--sidebar-primary-foreground": primaryForeground,
} as const;
