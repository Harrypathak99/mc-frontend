import { VerifyEmail } from "@/components/auth/verify-email";
import { Button } from "@/components/ui/button";

export default async function VerifyEmailPage(props: PageProps<"/verify-email">) {
  const searchParams = await props.searchParams;
  const token = typeof searchParams.token === "string" ? searchParams.token : "";

  if (!token) {
    return (
      <div className="space-y-6 text-center">
        <div className="space-y-1.5">
          <h1 className="font-heading text-[1.7rem] font-semibold tracking-tight">
            Missing verification link
          </h1>
          <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted-foreground">
            The verification link you followed is incomplete.
          </p>
        </div>
        <Button asChild size="lg" className="w-full">
          <a href="/login">Sign in</a>
        </Button>
      </div>
    );
  }

  return <VerifyEmail token={token} />;
}
