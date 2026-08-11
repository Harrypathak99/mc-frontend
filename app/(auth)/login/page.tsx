import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;
  const next =
    typeof searchParams.next === "string" && searchParams.next.startsWith("/")
      ? searchParams.next
      : "/dashboard";
  const error =
    typeof searchParams.error === "string" ? searchParams.error : undefined;

  return (
    <Suspense>
      <LoginForm next={next} error={error} />
    </Suspense>
  );
}
