import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function ResetPasswordPage(props: PageProps<"/reset-password">) {
  const searchParams = await props.searchParams;
  const token = typeof searchParams.token === "string" ? searchParams.token : "";

  if (!token) {
    return (
      <div className="space-y-6 text-center">
        <div className="space-y-1.5">
          <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
            Missing reset link
          </h1>
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
            The reset link you followed is incomplete. Request a new one and try
            again.
          </p>
        </div>
        <Button asChild size="lg" className="w-full">
          <a href="/forgot-password">Request a new link</a>
        </Button>
      </div>
    );
  }

  return (
    <Card className="border-transparent bg-transparent shadow-none">
      <CardContent className="p-0">
        <ResetPasswordForm token={token} />
      </CardContent>
    </Card>
  );
}
