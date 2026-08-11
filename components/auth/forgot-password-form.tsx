"use client";

import * as React from "react";
import { z } from "zod";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Loader2, MailCheck, ArrowLeft } from "lucide-react";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
});

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  const visible = name.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(name.length - 2, 3))}@${domain}`;
}

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [sent, setSent] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [resending, setResending] = React.useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.flatten().fieldErrors.email?.[0]);
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/api/auth/forgot-password", { email: parsed.data.email });
      setSent(parsed.data.email);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Something went wrong. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      await api.post("/api/auth/forgot-password", { email: sent! });
      toast.success("Reset email sent again.");
    } finally {
      setResending(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="size-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
            Check your inbox
          </h1>
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
            We sent a password reset link to{" "}
            <span className="font-medium text-foreground">{maskEmail(sent)}</span>
            . The link expires in 30 minutes.
          </p>
        </div>
        <Button variant="outline" className="w-full" onClick={resend} disabled={resending}>
          {resending && <Loader2 className="animate-spin" />}
          Resend email
        </Button>
        <a
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          <ArrowLeft className="size-4" /> Back to sign in
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
          Forgot your password?
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Enter the email you signed up with and we&apos;ll send you a reset link.
        </p>
      </div>

      <FormField
        label="Email"
        id="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        error={error}
        onChange={(e) => {
          setEmail(e.target.value);
          if (error) setError(undefined);
        }}
      />

      <Button type="submit" className="w-full" disabled={submitting} size="lg">
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? "Sending link…" : "Send reset link"}
      </Button>

      <a
        href="/login"
        className="flex items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft className="size-4" /> Back to sign in
      </a>
    </form>
  );
}
