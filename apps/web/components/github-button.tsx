"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function GithubButton() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function continueWithGithub() {
    const { error } = await authClient.signIn.social({
      provider: "github",
      callbackURL: "/dashboard",
      errorCallbackURL: "/login",
    });

    if (error) {
      setErrorMessage(error.message ?? "Could not continue with GitHub.");
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={continueWithGithub} className="mt-3">
        Continue with GitHub
      </Button>
      {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
    </>
  );
}
