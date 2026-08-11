import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/common/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Brand variant="mark" markClassName="size-10" />
      <div className="space-y-2">
        <p className="font-heading text-5xl font-semibold tracking-tight">404</p>
        <h1 className="font-heading text-xl font-semibold tracking-tight">
          This page drifted off
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist, or was moved. Let&apos;s get
          you back somewhere useful.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/">Go home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
