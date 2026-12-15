"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ManagedUserListSchema,
  RegistrationSchema,
  type Registration,
  type SetUserRoleRequest,
} from "@focuslog/shared";
import { fetchFromApi } from "./api";
import { authClient } from "./auth-client";

export const USERS_PAGE_SIZE = 50;

const adminKeys = {
  users: ["admin", "users"] as const,
  usersPage: (page: number) => [...adminKeys.users, page] as const,
  registration: ["admin", "registration"] as const,
};

type AuthResult = { data: unknown; error: { message?: string } | null };

async function unwrapAuthResult(request: Promise<AuthResult>) {
  const { data, error } = await request;
  if (error) {
    throw new Error(error.message ?? "The request failed.");
  }
  return data;
}

async function fetchUsers(page: number) {
  const data = await unwrapAuthResult(
    authClient.admin.listUsers({
      query: {
        limit: USERS_PAGE_SIZE,
        offset: page * USERS_PAGE_SIZE,
        sortBy: "createdAt",
        sortDirection: "asc",
      },
    }),
  );
  const list = ManagedUserListSchema.parse(data);
  // better-auth answers a database error with an empty list, but the admin is always in it.
  if (list.total === 0) {
    throw new Error("Could not load the users.");
  }
  return list;
}

function setUserRole(request: SetUserRoleRequest) {
  return unwrapAuthResult(authClient.admin.setRole(request));
}

function banUser(userId: string) {
  return unwrapAuthResult(authClient.admin.banUser({ userId }));
}

function unbanUser(userId: string) {
  return unwrapAuthResult(authClient.admin.unbanUser({ userId }));
}

function removeUser(userId: string) {
  return unwrapAuthResult(authClient.admin.removeUser({ userId }));
}

function fetchRegistration() {
  return fetchFromApi("/registration", RegistrationSchema);
}

function updateRegistration(registration: Registration) {
  return fetchFromApi("/registration", RegistrationSchema, {
    method: "PUT",
    body: JSON.stringify(registration),
  });
}

export function useUsers(page: number) {
  return useQuery({
    queryKey: adminKeys.usersPage(page),
    queryFn: () => fetchUsers(page),
    placeholderData: keepPreviousData,
  });
}

function useRefreshUsers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: adminKeys.users });
}

export function useSetUserRole() {
  return useMutation({ mutationFn: setUserRole, onSuccess: useRefreshUsers() });
}

export function useBanUser() {
  return useMutation({ mutationFn: banUser, onSuccess: useRefreshUsers() });
}

export function useUnbanUser() {
  return useMutation({ mutationFn: unbanUser, onSuccess: useRefreshUsers() });
}

export function useRemoveUser() {
  return useMutation({ mutationFn: removeUser, onSuccess: useRefreshUsers() });
}

export function useRegistration() {
  return useQuery({ queryKey: adminKeys.registration, queryFn: fetchRegistration });
}

export function useUpdateRegistration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateRegistration,
    onSuccess: (registration) => queryClient.setQueryData(adminKeys.registration, registration),
  });
}
