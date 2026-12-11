"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type FormResult = { error: string | null; message: string | null };

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [result, submitProfile, isPending] = useActionState<FormResult | null, FormData>(
    saveProfile,
    null,
  );

  async function saveProfile(_previous: FormResult | null, formData: FormData) {
    const newName = String(formData.get("name")).trim();
    if (newName === "") {
      return { error: "Name cannot be empty.", message: null };
    }

    const { error } = await authClient.updateUser({ name: newName });
    if (error) {
      return { error: error.message ?? "Could not save your profile.", message: null };
    }

    router.refresh();
    return { error: null, message: "Profile saved." };
  }

  return (
    <form action={submitProfile} className="flex w-full max-w-md flex-col gap-4">
      <FormField label="Name" name="name" autoComplete="name" defaultValue={name} />
      <FormField
        label="Email"
        name="email"
        type="email"
        defaultValue={email}
        readOnly
        disabled
        required={false}
      />
      {result?.error && <p className="text-sm text-destructive">{result.error}</p>}
      {result?.message && <p className="text-sm text-muted-foreground">{result.message}</p>}
      <Button type="submit" disabled={isPending} className="self-end">
        Save profile
      </Button>
    </form>
  );
}
