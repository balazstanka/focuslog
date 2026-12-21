import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { GithubLogin } from "@/components/github-login";

const DEFAULT_ERROR = "Could not log in with GitHub. Please try again.";

const ERROR_MESSAGES = new Map([
  ["registration_closed", "This server does not accept new users."],
  ["account_not_linked", "This email already has an account. Log in with your password."],
  ["access_denied", "GitHub login was cancelled."],
  ["state_mismatch", "The login expired. Please try again."],
  ["email_not_found", "GitHub did not share an email address."],
]);

type SearchParams = Promise<{
  error?: string | string[];
}>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-4">
      <Suspense>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <LoginForm
        githubLogin={
          <Suspense fallback={null}>
            <GithubLogin />
          </Suspense>
        }
      />
    </div>
  );
}

async function LoginError({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;

  if (!error) {
    return null;
  }
  return (
    <p className="text-sm text-destructive">{ERROR_MESSAGES.get(String(error)) ?? DEFAULT_ERROR}</p>
  );
}
