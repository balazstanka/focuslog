import { z } from "zod";
import {
  ActivityBatchResponseSchema,
  HandshakeResponseSchema,
  HeartbeatResponseSchema,
  PROTOCOL_VERSION,
  type ActivityBatch,
  type HandshakeRequest,
} from "@focuslog/shared";
import type { ConnectionSettings } from "./connection-settings";
import { describeError } from "./log";

const REQUEST_TIMEOUT_MS = 5_000;

const ErrorBodySchema = z.object({ statusCode: z.number(), message: z.unknown() });

export class ServerUnreachableError extends Error {}

export class NotFocuslogError extends Error {}

export class RequestRejectedError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type ApiClient = ReturnType<typeof createApiClient>;

export function createApiClient({ server, apiKey }: ConnectionSettings) {
  async function post<T>(path: string, schema: z.ZodType<T>, body?: unknown): Promise<T> {
    const response = await send(`${server}/api/tracker/${path}`, apiKey, body);
    if (response.status >= 500) {
      throw new ServerUnreachableError(`${server} answered with status ${response.status}`);
    }
    if (response.status >= 300 && response.status < 400) {
      const target = response.headers.get("location") ?? "another address";
      throw new NotFocuslogError(`${server} redirects to ${target}. Pass the final address to -s.`);
    }
    const content: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw toRejection(server, response.status, content);
    }
    const result = schema.safeParse(content);
    if (!result.success) {
      throw notFocuslog(server);
    }
    return result.data;
  }

  return {
    handshake() {
      const request: HandshakeRequest = {
        protocolVersion: PROTOCOL_VERSION,
        platform: process.platform,
      };
      return post("handshake", HandshakeResponseSchema, request);
    },
    heartbeat() {
      return post("heartbeat", HeartbeatResponseSchema);
    },
    uploadActivities(batch: ActivityBatch) {
      return post("activities", ActivityBatchResponseSchema, batch);
    },
  };
}

async function send(url: string, apiKey: string, body: unknown) {
  try {
    return await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new ServerUnreachableError(`Cannot reach ${url}: ${describeNetworkError(error)}`);
  }
}

function toRejection(server: string, status: number, content: unknown) {
  const body = ErrorBodySchema.safeParse(content);
  if (!body.success) {
    return notFocuslog(server);
  }
  const { message } = body.data;
  return new RequestRejectedError(
    status,
    typeof message === "string" ? message : JSON.stringify(message),
  );
}

function notFocuslog(server: string) {
  return new NotFocuslogError(
    `${server} answered, but it isn't a Focuslog server with tracker support. Check the address.`,
  );
}

// fetch reports every network failure as "fetch failed" and hides the reason in the cause.
function describeNetworkError(error: unknown) {
  if (!(error instanceof Error) || !(error.cause instanceof Error)) {
    return describeError(error);
  }
  const { cause } = error;
  return cause.message || ("code" in cause ? String(cause.code) : error.message);
}
