import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthSessionSchema } from "@focuslog/shared";
import { env } from "./env";

export async function getSession() {
  const cookieStore = await cookies();
  const response = await fetch(`${env.API_URL}/api/auth/get-session`, {
    headers: { cookie: cookieStore.toString() },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return AuthSessionSchema.nullable().parse(await response.json());
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return session.user;
}

export async function getCurrentAdmin() {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return user;
}
