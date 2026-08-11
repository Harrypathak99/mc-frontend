/**
 * Site-wide configuration.
 *
 * This is the single place to change your product's name, tagline, links
 * and logo. The <Brand /> component reads from here, so updating these
 * values restyles the whole app.
 */

export const site = {
  /** Your product / company name. */
  name: "MapCanvas",

  /** Shown under the logo in the sidebar and on the marketing page. */
  tagline: "Publication-ready maps from your GIS data.",

  /** Short description used for SEO / meta tags. */
  description:
    "Upload SHP, GeoJSON or KML. Choose a template. Customize your map. Export print-ready PDF or image — without learning QGIS or ArcGIS Layout.",

  /** Public URL of the deployed app (used for links in emails). */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  /** Contact email shown in the footer and email sender name. */
  contactEmail: "hello@mapcanvas.app",

  /**
   * Logo. Leave `src` as `null` to use the built-in monogram mark
   * (rendered from `monogram`). Drop a file in /public and set the path
   * (e.g. "/logo.svg") to use your own artwork instead.
   */
  logo: {
    src: null as string | null,
    monogram: "M",
  },

  links: {
    twitter: "https://twitter.com",
    github: "https://github.com",
  },

  /** Auth session / token tuning (must match the backend). */
  auth: {
    accessTokenCookie: "mc_access",
    refreshTokenCookie: "mc_refresh",
  },
} as const;

/** Default nav section group shown in the app sidebar. */
export const workspaceNav = [
  {
    label: "Workspace",
    items: [
      { title: "My Maps", href: "/dashboard", icon: "overview" },
      { title: "Templates", href: "/templates", icon: "activity" },
    ],
  },
  {
    label: "Account",
    items: [{ title: "Settings", href: "/settings", icon: "settings" }],
  },
] as const;
