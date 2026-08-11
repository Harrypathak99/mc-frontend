"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Loader2, CheckCircle2, KeyRound } from "lucide-react";

const schema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72)
      .regex(/[a-z]/, "Add at least one lowercase letter.")
      .regex(/[A-Z]/, "Add at least one uppercase letter.")
      .regex(/\d/, "Add at least one number."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<{ password?: string; confirm?: string }>({});
  const [done, setDone] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse({ password, confirm });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({ password: fieldErrors.password?.[0], confirm: fieldErrors.confirm?.[0] });
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/api/auth/reset-password", {
        token,
        password: parsed.data.password,
      });
      toast.success("Password updated. Sign in with your new password.");
      setDone(true);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to reset your password. The link may be invalid or expired."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-6 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 className="size-7" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
            All set
          </h1>
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
            Your password has been updated. You can now sign in with your new
            password.
          </p>
        </div>
        <Button className="w-full" size="lg" onClick={() => router.replace("/login")}>
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
          Choose a new password
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Make it something memorable — you&apos;ll need it to sign back in.
        </p>
      </div>

      <Alert variant="default" className="bg-primary/[0.06] text-primary">
        <KeyRound className="size-4" />
        <AlertTitle className="text-sm font-medium">Reset link verified</AlertTitle>
        <AlertDescription className="text-sm">
          This link is valid for one-time use.
        </AlertDescription>
      </Alert>

      <FormField
        label="New password"
        id="password"
        type="password"
        autoComplete="new-password"
        placeholder="8+ characters"
        value={password}
        error={errors.password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (errors.password) setErrors((er) => ({ ...er, password: undefined }));
        }}
      />
      <FormField
        label="Confirm new password"
        id="confirm"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat your new password"
        value={confirm}
        error={errors.confirm}
        onChange={(e) => {
          setConfirm(e.target.value);
          if (errors.confirm) setErrors((er) => ({ ...er, confirm: undefined }));
        }}
      />

      <Button type="submit" className="w-full" disabled={submitting} size="lg">
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
