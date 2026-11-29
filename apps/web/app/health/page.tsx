import { connection } from "next/server";
import { Suspense } from "react";
import { HealthResponseSchema } from "@focuslog/shared";
import { env } from "@/lib/env";

export default function HealthPage() {
  return (
    <div className="mx-auto mt-6 flex w-full max-w-5xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Health Check</h1>
      <Suspense fallback={<p>Checking backend...</p>}>
        <BackendHealth />
      </Suspense>
    </div>
  );
}

async function BackendHealth() {
  await connection();
  const health = await fetchBackendHealth();

  if (!health?.ok) {
    return <p className="text-2xl text-destructive">Something went wrong...</p>;
  }

  return <p>Protocol version: {health.protocol}</p>;
}

async function fetchBackendHealth() {
  try {
    const response = await fetch(`${env.API_URL}/api/health`, { cache: "no-store" });
    return HealthResponseSchema.parse(await response.json());
  } catch (error) {
    console.error(error);
    return null;
  }
}
