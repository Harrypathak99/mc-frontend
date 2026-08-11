"use client";

import * as React from "react";
import { toast } from "sonner";
import { MailWarning, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";

export function VerifyBanner() {
  const { user } = useAuth();
  const [sending, setSending] = React.useState(false);

  if (!user || user.isEmailVerified) return null;

  async function resend() {
    if (!user) return;
    setSending(true);
    try {
      await api.post("/api/auth/resend-verification", { email: user.email });
      toast.success("Verification email sent. Check your inbox.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to resend.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 border-b bg-primary/[0.05] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="flex items-center gap-2 text-[0.8rem] text-foreground/80">
        <MailWarning className="size-4 shrink-0 text-primary" />
        Please verify your email address to unlock everything.
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={resend}
        disabled={sending}
        className="h-7 self-start sm:self-auto"
      >
        {sending && <Loader2 className="animate-spin" />}
        {sending ? "Sending…" : "Resend verification email"}
      </Button>
    </div>
  );
}
