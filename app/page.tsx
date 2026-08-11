import Link from "next/link";
import {
  UploadCloud,
  LayoutTemplate,
  Map as MapIcon,
  FileDown,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { SiteHeader } from "@/components/landing/site-header";
import { Footer } from "@/components/landing/footer";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";

const FEATURES = [
  {
    icon: UploadCloud,
    title: "Upload any GIS data",
    body: "GeoJSON, KML, or Shapefile — MapCanvas reprojects, validates and inspects your data, then handles the heavy lifting for you.",
  },
  {
    icon: LayoutTemplate,
    title: "A template that fits",
    body: "Pick from basic, administrative, planning, disaster and survey layouts. Page size, margins, and the map frame are set up automatically.",
  },
  {
    icon: MapIcon,
    title: "A real map engine",
    body: "Drag, resize and snap every cartographic element — title, legend, north arrow, scale bar, grid and border — right on the page.",
  },
  {
    icon: FileDown,
    title: "Print-ready output",
    body: "Export crisp PNG at any DPI or vector PDFs where titles, borders and arrows stay sharp no matter how far you zoom.",
  },
];

const STACK = ["GeoJSON", "KML", "Shapefile", "MapLibre GL", "Next.js", "TypeScript", "Tailwind CSS", "PDF"];

function HeroMock() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-8 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary/25 via-primary/5 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-xl">
        {/* Browser chrome */}
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="size-2.5 rounded-full bg-border" />
          <span className="ml-3 flex-1 truncate rounded-md bg-background px-3 py-1 text-[0.65rem] text-muted-foreground">
            {site.url.replace(/^https?:\/\//, "")}
          </span>
        </div>
        {/* Editor mock */}
        <div className="p-3">
          <div className="flex items-center justify-between text-[0.6rem]">
            <span className="font-semibold text-foreground">Neighbourhood Parcels</span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
              A4 · 300 DPI
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-[52px_1fr] gap-2">
            <div className="space-y-1.5 rounded-lg border bg-muted/40 p-1.5">
              {["Title", "Legend", "Arrow", "Scale"].map((l) => (
                <div
                  key={l}
                  className={`rounded px-1.5 py-0.5 text-[0.5rem] ${
                    l === "Legend"
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  {l}
                </div>
              ))}
            </div>
            <div className="rounded-lg border p-2">
              {/* Page mock */}
              <div className="relative mx-auto aspect-[3/2] w-full overflow-hidden rounded-sm bg-white shadow-sm">
                <div className="absolute inset-x-[12%] top-[8%] bottom-[10%] rounded-sm bg-[#eef1f4]" />
                <div className="absolute top-[4%] left-1/2 -translate-x-1/2 text-[0.5rem] font-semibold">
                  Neighbourhood Parcels
                </div>
                <div className="absolute bottom-[4%] left-[6%] text-[0.4rem] text-muted-foreground">
                  ▬ Legend: 2 items
                </div>
                <div className="absolute top-[6%] right-[6%] text-[0.45rem] font-bold">
                  N
                </div>
                <div className="absolute inset-x-[12%] top-[8%] bottom-[10%] rounded-sm border border-dashed border-primary/40" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -right-6 -bottom-6 hidden rounded-xl border bg-card px-4 py-3 shadow-lg sm:block">
        <p className="text-[0.6rem] uppercase tracking-wide text-muted-foreground">
          Export
        </p>
        <p className="flex items-center gap-1.5 text-[0.7rem] font-medium text-foreground">
          <FileDown className="size-3.5 text-emerald-600" /> PDF · PNG ready
        </p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-dot-grid absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_0%,black,transparent)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-16 pb-20 sm:pt-24 sm:pb-28 lg:grid-cols-2">
            <div className="animate-enter">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" />
                Publication-ready maps, in minutes
              </p>
              <h1 className="font-heading text-[2.6rem] leading-[1.05] font-semibold tracking-tight text-balance sm:text-[3.4rem]">
                A print layout editor for people who don&apos;t live in QGIS.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                Upload SHP, GeoJSON or KML. {site.name} builds a map on a
                template, you drag the title and legend into place, then export
                a print-ready PDF or image.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/new">
                    Start a map <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <a href="#features">See what&apos;s inside</a>
                </Button>
              </div>
              <p className="mt-6 text-xs text-muted-foreground">
                Free to start · No credit card · Your data stays in the browser
              </p>
            </div>

            <div className="animate-enter [animation-delay:120ms]">
              <HeroMock />
            </div>
          </div>
        </section>

        {/* Stack strip */}
        <section className="border-y bg-card/50">
          <div className="mx-auto max-w-6xl px-5 py-6">
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
              {STACK.map((tech) => (
                <li
                  key={tech}
                  className="text-sm font-medium text-muted-foreground"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              How it works
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              From shapefile to print, without the learning curve.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Upload. Pick a template. Drag your layout into shape. Export.
              That&apos;s the whole workflow.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="group rounded-2xl border bg-card p-6 transition-shadow hover:shadow-md"
              >
                <span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:-translate-y-0.5">
                  <Icon className="size-5" />
                </span>
                <h3 className="font-heading text-lg font-semibold tracking-tight">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section id="start" className="border-t bg-sidebar text-sidebar-foreground">
          <div className="mx-auto max-w-3xl px-5 py-20 text-center sm:py-24">
            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Your next map is one upload away.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-sidebar-foreground/70">
              No account needed to try it. Drop in a file, pick a template, and
              export the result.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/new">
                  Start a map <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
