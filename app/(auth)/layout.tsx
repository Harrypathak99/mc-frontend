import { Brand } from "@/components/common/brand";
import { site } from "@/config/site";

const QUOTE = {
  text: "The first version was live in an afternoon. The auth just worked — verification emails, password resets, the whole loop.",
  author: "Maya Chen",
  role: "Founder, Fieldnotes",
  initials: "MC",
};

/**
 * Shared shell for the auth pages: a quiet editorial left panel with
 * the brand and a right panel holding the form.
 */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
      {/* Brand panel */}
      <aside className="bg-grain relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-[0.35]" />
        <div className="pointer-events-none absolute -top-40 -right-40 size-[26rem] rounded-full bg-primary/25 blur-3xl" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          <Brand variant="full" markClassName="size-9" />

          <div className="max-w-md space-y-6">
            <p className="font-heading text-[2.6rem] leading-[1.08] font-semibold tracking-tight text-balance xl:text-[3.1rem]">
              A calmer way to launch your next thing.
            </p>
            <p className="text-[0.95rem] leading-relaxed text-sidebar-foreground/70">
              {site.name} is a starter kit with authentication already wired
              end to end. Sign in below and make it yours.
            </p>
          </div>

          <div className="relative z-10 max-w-sm rounded-2xl border border-sidebar-border bg-white/[0.04] p-5 backdrop-blur-sm">
            <p className="font-heading text-[1.05rem] leading-relaxed text-sidebar-foreground/90">
              &ldquo;{QUOTE.text}&rdquo;
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/20 text-xs font-semibold text-primary-foreground">
                {QUOTE.initials}
              </span>
              <div className="leading-tight">
                <p className="text-sm font-medium">{QUOTE.author}</p>
                <p className="text-xs text-sidebar-foreground/60">{QUOTE.role}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Form panel */}
      <main className="bg-grain relative flex min-h-dvh flex-col items-center justify-center px-5 py-12 sm:px-8">
        <div className="mb-10 self-start lg:hidden">
          <Brand variant="wordmark" />
        </div>
        <div className="animate-enter w-full max-w-sm">{children}</div>
        <p className="mt-12 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </p>
      </main>
    </div>
  );
}
