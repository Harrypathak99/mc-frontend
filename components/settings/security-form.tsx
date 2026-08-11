"use client";

import * as React from "react";
import { z } from "zod";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Loader2, Monitor, Smartphone } from "lucide-react";
import { Separator } from "@/components/ui/separator";

const schema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72)
      .regex(/[a-z]/, "Add at least one lowercase letter.")
      .regex(/[A-Z]/, "Add at least one uppercase letter.")
      .regex(/\d/, "Add at least one number."),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

type Values = z.infer<typeof schema>;

export function SecurityForm() {
  const [values, setValues] = React.useState<Values>({
    current: "",
    next: "",
    confirm: "",
  });
  const [errors, setErrors] = React.useState<Partial<Values>>({});
  const [saving, setSaving] = React.useState(false);

  function update<K extends keyof Values>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors as Partial<Values>);
      return;
    }

    setSaving(true);
    try {
      await api.patch("/api/auth/change-password", {
        currentPassword: parsed.data.current,
        newPassword: parsed.data.next,
      });
      toast.success("Password changed. Your other sessions were signed out.");
      setValues({ current: "", next: "", confirm: "" });
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to change password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <div className="space-y-5">
        <FormField
          label="Current password"
          id="current"
          type="password"
          autoComplete="current-password"
          value={values.current}
          error={errors.current}
          onChange={(e) => update("current", e.target.value)}
        />
        <FormField
          label="New password"
          id="next"
          type="password"
          autoComplete="new-password"
          description="Use 8+ characters with upper & lowercase and a number."
          value={values.next}
          error={errors.next}
          onChange={(e) => update("next", e.target.value)}
        />
        <FormField
          label="Confirm new password"
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          error={errors.confirm}
          onChange={(e) => update("confirm", e.target.value)}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {saving ? "Updating…" : "Update password"}
        </Button>
      </div>

      <Separator />

      <div>
        <h3 className="text-sm font-medium">Active sessions</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Signing out of other devices is a later step — this is a placeholder.
        </p>
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-3 rounded-xl border p-3">
            <Monitor className="size-4 text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm font-medium">This device</p>
              <p className="text-xs text-muted-foreground">Current session</p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[0.68rem] font-medium text-emerald-600 dark:text-emerald-400">
              Active
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-xl border p-3 opacity-60">
            <Smartphone className="size-4 text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm font-medium">Mobile device</p>
              <p className="text-xs text-muted-foreground">Placeholder session</p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
