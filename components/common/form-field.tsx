"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

type FormFieldProps = React.ComponentProps<typeof Input> & {
  label: string;
  error?: string;
  description?: string;
  trailing?: React.ReactNode;
};

/**
 * Label + control + helper/error text in one unit. Wraps the shadcn
 * Field primitives so auth/profile forms share identical structure.
 */
export function FormField({
  label,
  id,
  error,
  description,
  trailing,
  ...inputProps
}: FormFieldProps) {
  return (
    <Field>
      <div className="flex items-center justify-between">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {trailing}
      </div>
      <FieldContent>
        <Input id={id} aria-invalid={Boolean(error)} {...inputProps} />
        {description && !error && (
          <FieldDescription>{description}</FieldDescription>
        )}
        <FieldError errors={error ? [{ message: error }] : undefined} />
      </FieldContent>
    </Field>
  );
}

/**
 * Inline "forgot password" style link aligned with a field label.
 */
export function FieldLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Button
      asChild
      variant="link"
      size="xs"
      className={cn("h-auto p-0 text-[0.8125rem]", className)}
    >
      <a href={href}>{children}</a>
    </Button>
  );
}
