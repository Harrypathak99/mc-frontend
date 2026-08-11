"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api";
import { FormField } from "@/components/common/form-field";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Loader2 } from "lucide-react";
import { site } from "@/config/site";

const registerSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters.")
      .max(40),
    lastName: z.string().trim().min(1, "Last name is required.").max(40),
    email: z.string().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72)
      .regex(/[a-z]/, "Add at least one lowercase letter.")
      .regex(/[A-Z]/, "Add at least one uppercase letter.")
      .regex(/\d/, "Add at least one number."),
    confirm: z.string(),
    terms: z.boolean(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  })
  .refine((v) => v.terms === true, {
    message: "You need to accept the terms to continue.",
    path: ["terms"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

const initialValues: RegisterValues = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirm: "",
  terms: false,
};

export function RegisterForm() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [values, setValues] = React.useState<RegisterValues>(initialValues);
  const [errors, setErrors] = React.useState<Partial<Record<keyof RegisterValues, string>>>({});
  const [submitting, setSubmitting] = React.useState(false);

  function update<K extends keyof RegisterValues>(key: K, value: RegisterValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors as Partial<Record<keyof RegisterValues, string>>);
      return;
    }

    setSubmitting(true);
    try {
      const user = await signUp({
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (user.isEmailVerified) {
        toast.success("Account created. Welcome aboard.");
      } else {
        toast.success("Account created — check your inbox to verify your email.");
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Unable to create your account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
          Create your account
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Free to start. No card required.
        </p>
      </div>

      <GoogleButton />

      <OrDivider />

      <div className="grid grid-cols-2 gap-3">
        <FormField
          label="First name"
          id="firstName"
          autoComplete="given-name"
          placeholder="Ada"
          value={values.firstName}
          error={errors.firstName}
          onChange={(e) => update("firstName", e.target.value)}
        />
        <FormField
          label="Last name"
          id="lastName"
          autoComplete="family-name"
          placeholder="Lovelace"
          value={values.lastName}
          error={errors.lastName}
          onChange={(e) => update("lastName", e.target.value)}
        />
      </div>

      <FormField
        label="Work email"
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
        autoComplete="new-password"
        placeholder="8+ characters"
        description="Use 8+ characters with upper & lowercase and a number."
        value={values.password}
        error={errors.password}
        onChange={(e) => update("password", e.target.value)}
      />

      <FormField
        label="Confirm password"
        id="confirm"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        value={values.confirm}
        error={errors.confirm}
        onChange={(e) => update("confirm", e.target.value)}
      />

      <Field>
        <div className="flex items-start gap-2.5">
          <Checkbox
            id="terms"
            checked={values.terms}
            onCheckedChange={(checked) => update("terms", checked === true)}
            className="mt-0.5"
          />
          <div className="space-y-1">
            <FieldLabel htmlFor="terms" className="text-[0.8125rem] leading-relaxed font-normal text-muted-foreground">
              I agree to the{" "}
              <a href="/terms" className="font-medium text-foreground underline underline-offset-4">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="/privacy" className="font-medium text-foreground underline underline-offset-4">
                Privacy Policy
              </a>
              .
            </FieldLabel>
            {errors.terms && <FieldError>{errors.terms}</FieldError>}
          </div>
        </div>
      </Field>

      <Button type="submit" className="w-full" disabled={submitting} size="lg">
        {submitting && <Loader2 className="animate-spin" />}
        {submitting ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <a
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Sign in
        </a>
      </p>

      <p className="text-center text-xs leading-relaxed text-muted-foreground/80">
        By joining you agree to how {site.name} handles your data.
      </p>
    </form>
  );
}
