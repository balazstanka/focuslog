import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PasswordStatusSchema, type SetPasswordRequest } from "@focuslog/shared";
import { fetchFromApi } from "./api";
import { authClient } from "./auth-client";

const accountKeys = { all: ["accounts"] as const };

const PASSWORD_PROVIDER_ID = "credential";

async function fetchLinkedAccounts() {
  const { data, error } = await authClient.listAccounts();
  if (error) {
    throw new Error(error.message ?? "Could not load your linked accounts.");
  }
  return data;
}

async function unlinkAccount(accountId: string) {
  const { error } = await authClient.unlinkAccount({ accountId });
  if (error) {
    throw new Error(error.message ?? "Could not disconnect GitHub.");
  }
}

function setPassword(request: SetPasswordRequest) {
  return fetchFromApi("/users/me/password", PasswordStatusSchema, {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function hasPassword(accounts: { providerId: string }[]) {
  return accounts.some((account) => account.providerId === PASSWORD_PROVIDER_ID);
}

export function useLinkedAccounts() {
  return useQuery({ queryKey: accountKeys.all, queryFn: fetchLinkedAccounts });
}

function useRefreshAccounts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: accountKeys.all });
}

export function useUnlinkAccount() {
  return useMutation({ mutationFn: unlinkAccount, onSuccess: useRefreshAccounts() });
}

export function useSetPassword() {
  return useMutation({ mutationFn: setPassword, onSuccess: useRefreshAccounts() });
}
