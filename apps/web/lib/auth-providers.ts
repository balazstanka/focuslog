import { AuthProviders, AuthProvidersSchema } from "@focuslog/shared";
import { connection } from "next/server";
import { env } from "./env";

export async function fetchAuthProviders(): Promise<AuthProviders> {
  await connection();
  try {
    const response = await fetch(`${env.API_URL}/api/auth-providers`, { cache: "no-store" });
    return AuthProvidersSchema.parse(await response.json());
  } catch (error) {
    console.error(error);
    return { github: false };
  }
}
