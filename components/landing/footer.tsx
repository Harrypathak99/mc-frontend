import Link from "next/link";
import { Brand } from "@/components/common/brand";
import { site } from "@/config/site";

export function Footer() {
  return (
    <footer className="border-t bg-sidebar text-sidebar-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-10 sm:flex-row sm:justify-between">
        <Link href="/" aria-label={`${site.name} home`}>
          <Brand variant="mark" />
        </Link>
        <p className="text-center text-xs text-sidebar-foreground/60">
          © {new Date().getFullYear()} {site.name}. Built on the {site.name} starter.
        </p>
        <nav className="flex items-center gap-5 text-sm text-sidebar-foreground/70">
          <a href={site.links.github} target="_blank" rel="noreferrer" className="transition-colors hover:text-sidebar-foreground">
            GitHub
          </a>
          <a href={site.links.twitter} target="_blank" rel="noreferrer" className="transition-colors hover:text-sidebar-foreground">
            Twitter
          </a>
          <a href={`mailto:${site.contactEmail}`} className="transition-colors hover:text-sidebar-foreground">
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
}
