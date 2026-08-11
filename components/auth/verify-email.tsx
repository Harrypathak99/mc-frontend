"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Loader2, XCircle, MailCheck } from "lucide-react";

type State =
  | { phase: "verifying" }
  | { phase: "success" }
  | { phase: "error"; message: string };

export function VerifyEmail({ token }: { token: string }) {
  const router = useRouter();
  const { refreshUser, isAuthenticated } = useAuth();
  const [state, setState] = React.useState<State>({ phase: "verifying" });
  const [resending, setResending] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        await api.post("/api/auth/verify-email", { token });
        if (active) {
          setState({ phase: "success" });
          if (isAuthenticated) await refreshUser();
        }
      } catch (error) {
        if (!active) return;
        setState({
          phase: "error",
          message:
            error instanceof ApiError
              ? error.message
              : "This verification link is invalid or has expired.",
        });
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function resend() {
    setResending(true);
    try {
      await api.post("/api/auth/resend-verification", { token });
      toast.success("A fresh verification email is on its way.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to resend.");
    } finally {
      setResending(false);
    }
  }

  if (state.phase === "verifying") {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Verifying your email…</p>
      </div>
    );
  }

  if (state.phase === "error") {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <XCircle className="size-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
            Couldn&apos;t verify your email
          </h1>
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
            {state.message}
          </p>
        </div>
        <div className="space-y-2">
          <Button variant="outline" className="w-full" onClick={resend} disabled={resending}>
            {resending && <Loader2 className="animate-spin" />}
            Send a new link
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => router.replace("/login")}
          >
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <MailCheck className="size-7" />
      </div>
      <div className="space-y-1.5">
        <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
          Email verified
        </h1>
        <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
          Your email address is confirmed. You&apos;re all set.
        </p>
      </div>
      <div className="space-y-2">
        <Button className="w-full" size="lg" onClick={() => router.replace("/dashboard")}>
          Go to dashboard
        </Button>
        {!isAuthenticated && (
          <p className="text-center text-sm text-muted-foreground">
            Want to sign in instead?{" "}
            <a href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
              Sign in
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
