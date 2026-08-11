"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api";
import { FormField } from "@/components/common/form-field";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type LoginValues = z.infer<typeof loginSchema>;

const GOOGLE_ERRORS: Record<string, string> = {
  google_denied: "You cancelled Google sign-in. Use your email instead.",
  google_state_mismatch: "Google sign-in didn't complete. Please try again.",
  google_no_code: "Google sign-in didn't complete. Please try again.",
  google_failed: "Google sign-in failed. Please try again.",
  google_not_configured:
    "Google sign-in isn't set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the backend .env.",
};

export function LoginForm({
  next = "/dashboard",
  error,
}: {
  next?: string;
  error?: string;
}) {
  const router = useRouter();
  const { signIn } = useAuth();

  const [values, setValues] = React.useState<LoginValues>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = React.useState<Partial<LoginValues>>({});
  const [submitting, setSubmitting] = React.useState(false);

  function update<K extends keyof LoginValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors as Partial<LoginValues>);
      return;
    }

    setSubmitting(true);
    try {
      await signIn(parsed.data.email, parsed.data.password);
      toast.success("Welcome back.");
      router.replace(next);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to sign in. Please try again.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Sign in to pick up where you left off.
        </p>
      </div>

      {error && (
        <Alert variant="default" className="border-destructive/40 bg-destructive/5 text-destructive">
          <AlertDescription>{GOOGLE_ERRORS[error] ?? "Something went wrong. Please try again."}</AlertDescription>
        </Alert>
      )}

      <GoogleButton />

      <OrDivider />

      <FormField
        label="Email"
        id="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={values.email}
        error={errors.email}
        onChange={(e) => update("email", e.target.value)}
      />

      <FormField
        label="Password"
        id="password"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••"
        value={values.password}
        error={errors.password}
        trailing={
          <a
            href="/forgot-password"
            className="text-[0.8125rem] font-medium text-primary underline-offset-4 hover:underline"
          >
            Forgot password?
          </a>
        }
        onChange={(e) => update("password", e.target.value)}
      />

      <Button type="submit" className="w-full" disabled={submitting} size="lg">
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? "Signing in…" : "Sign in"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        New here?{" "}
        <a
          href="/register"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Create an account
        </a>
      </p>
    </form>
  );
}
