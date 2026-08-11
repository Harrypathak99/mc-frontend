"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";

const STEPS = [
  {
    id: "brand",
    title: "Make it yours",
    description: `Rename "${site.name}" and swap the logo in config/site.ts.`,
    href: "/settings",
  },
  {
    id: "feature",
    title: "Add your first feature",
    description:
      "Create a route under app/(app) and drop it in the sidebar via config/site.ts.",
    href: "/settings",
  },
  {
    id: "team",
    title: "Invite a teammate",
    description:
      "Registration is open — share your sign-up link and they're in.",
    href: "/settings",
  },
  {
    id: "email",
    title: "Connect real emails",
    description:
      "Point SMTP in backend/.env to send verification & reset mail for real.",
    href: "/settings",
  },
];

const STORAGE_KEY = "aster:getting-started";

export function GettingStarted() {
  const [done, setDone] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration-safe local persistence
      if (stored) setDone(new Set(JSON.parse(stored) as string[]));
    } catch {
      // ignore corrupted storage
    }
  }, []);

  function toggle(id: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // storage unavailable
      }
      return next;
    });
  }

  const progress = Math.round((done.size / STEPS.length) * 100);

  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Getting started
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            A few things to do before you ship.
          </p>
        </div>
        <span className="text-sm font-medium text-muted-foreground">
          {done.size}/{STEPS.length}
        </span>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ul className="mt-5 space-y-1">
        {STEPS.map((step) => {
          const checked = done.has(step.id);
          return (
            <li key={step.id} className="group relative">
              <button
                type="button"
                onClick={() => toggle(step.id)}
                className="flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted/60"
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                    checked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background"
                  )}
                >
                  {checked && <Check className="size-3.5" />}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-sm font-medium",
                      checked && "text-muted-foreground line-through decoration-muted-foreground/40"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="mt-0.5 block text-[0.8rem] leading-relaxed text-muted-foreground">
                    {step.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function QuickStart() {
  return (
    <section className="rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="font-heading text-lg font-semibold tracking-tight">
        What&apos;s next
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        Hooks for when you&apos;re ready to build.
      </p>
      <div className="mt-4 space-y-2.5">
        <Button asChild variant="outline" className="w-full justify-between">
          <a href="/settings">
            Edit your profile
            <span aria-hidden>→</span>
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full justify-between">
          <a href="/settings">
            Change your password
            <span aria-hidden>→</span>
          </a>
        </Button>
        <Button asChild variant="outline" className="w-full justify-between">
          <a href="/settings">
            Review account settings
            <span aria-hidden>→</span>
          </a>
        </Button>
      </div>
    </section>
  );
}
