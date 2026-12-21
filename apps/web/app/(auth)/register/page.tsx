import Link from "next/link";
import { Suspense } from "react";
import { fetchIsRegistrationOpen } from "@/lib/registration";
import { RegisterForm } from "./register-form";
import { GithubLogin } from "@/components/github-login";

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
      <RegistrationGate />
    </Suspense>
  );
}

async function RegistrationGate() {
  if (await fetchIsRegistrationOpen()) {
    return (
      <RegisterForm
        githubLogin={
          <Suspense fallback={null}>
            <GithubLogin />
          </Suspense>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Registration is closed</h1>
      <p className="text-sm text-muted-foreground">
        This server does not accept new users. If you already have an account,{" "}
        <Link
          href="/login"
          className="text-foreground underline decoration-primary underline-offset-3"
        >
          log in
        </Link>
        .
      </p>
    </div>
  );
}
