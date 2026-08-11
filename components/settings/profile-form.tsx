"use client";

import * as React from "react";
import { z } from "zod";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const schema = z.object({
  firstName: z.string().trim().min(2, "First name must be at least 2 characters.").max(40),
  lastName: z.string().trim().min(1, "Last name is required.").max(40),
});

type Values = z.infer<typeof schema>;

export function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const [values, setValues] = React.useState<Values>({
    firstName: user?.firstName ?? "",
    lastName: user?.lastName ?? "",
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
      await api.patch("/api/auth/profile", parsed.data);
      await refreshUser();
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <div className="flex items-center gap-4">
        <Avatar className="size-14 border">
          <AvatarFallback className="bg-primary/10 text-base font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium">Profile photo</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Avatar uploads are a later step — this placeholder is generated from
            your name.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          label="First name"
          id="firstName"
          autoComplete="given-name"
          value={values.firstName}
          error={errors.firstName}
          onChange={(e) => update("firstName", e.target.value)}
        />
        <FormField
          label="Last name"
          id="lastName"
          autoComplete="family-name"
          value={values.lastName}
          error={errors.lastName}
          onChange={(e) => update("lastName", e.target.value)}
        />
      </div>

      <FormField
        label="Email"
        id="email"
        type="email"
        value={user.email}
        disabled
        description="Changing your email isn't wired up yet — contact support for now."
      />

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
