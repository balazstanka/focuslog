import { connection } from "next/server";
import { RegistrationSchema } from "@focuslog/shared";
import { env } from "./env";

// When the API can't answer, the form still shows; the API refuses the sign-up itself.
export async function fetchIsRegistrationOpen() {
  await connection();
  try {
    const response = await fetch(`${env.API_URL}/api/registration`, { cache: "no-store" });
    return RegistrationSchema.parse(await response.json()).isOpen;
  } catch (error) {
    console.error(error);
    return true;
  }
}
