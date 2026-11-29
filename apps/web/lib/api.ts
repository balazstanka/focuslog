import { z } from "zod";

const ErrorBodySchema = z.object({
  message: z.union([z.string(), z.array(z.string())]),
});

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function fetchFromApi<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response));
  }

  return schema.parse(await response.json());
}

async function readErrorMessage(response: Response) {
  const body = ErrorBodySchema.safeParse(await response.json().catch(() => null));
  if (!body.success) {
    return `Request failed with status ${response.status}`;
  }
  const { message } = body.data;
  return Array.isArray(message) ? message.join(", ") : message;
}
