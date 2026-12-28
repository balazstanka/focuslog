"use client";

import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CurrentSessionResponseSchema,
  FocusSessionSchema,
  SessionListResponseSchema,
  SessionWithActivitiesSchema,
  type CurrentSessionResponse,
  type FocusSession,
  type StartSessionRequest,
} from "@focuslog/shared";
import { ApiError, fetchFromApi } from "./api";
import type { TimeRange } from "./session-time";

const CURRENT_SESSION_POLL_MS = 15_000;
const EXPIRED_SESSION_POLL_MS = 1_000;
const TODAY_POLL_MS = 30_000;

export const sessionKeys = {
  all: ["sessions"] as const,
  current: ["sessions", "current"] as const,
  ranges: ["sessions", "range"] as const,
  range: (range: TimeRange) => ["sessions", "range", range.from, range.to] as const,
  activities: (sessionId: string) => ["sessions", "activities", sessionId] as const,
};

export type SessionAction =
  | { type: "start"; request: StartSessionRequest }
  | { type: "pause" | "resume" | "stop"; sessionId: string };

function fetchCurrentSession() {
  return fetchFromApi("/sessions/current", CurrentSessionResponseSchema);
}

function fetchSessionsInRange({ from, to }: TimeRange) {
  const query = new URLSearchParams({ from: String(from), to: String(to) });
  return fetchFromApi(`/sessions?${query}`, SessionListResponseSchema);
}

function runSessionAction(action: SessionAction): Promise<FocusSession> {
  if (action.type === "start") {
    return fetchFromApi("/sessions", FocusSessionSchema, {
      method: "POST",
      body: JSON.stringify(action.request),
    });
  }
  return fetchFromApi(`/sessions/${action.sessionId}/${action.type}`, FocusSessionSchema, {
    method: "POST",
  });
}

function isActive(session: FocusSession) {
  return session.status === "running" || session.status === "paused";
}

function currentSessionPollMs(response: CurrentSessionResponse | undefined) {
  const session = response?.session;
  if (session?.status === "running" && session.plannedEndAt <= Date.now()) {
    return EXPIRED_SESSION_POLL_MS;
  }
  return CURRENT_SESSION_POLL_MS;
}

function fetchSessionActivities(sessionId: string) {
  return fetchFromApi(`/sessions/${sessionId}/activities?limit=500`, SessionWithActivitiesSchema);
}

export function useCurrentSession() {
  return useQuery({
    queryKey: sessionKeys.current,
    queryFn: fetchCurrentSession,
    refetchInterval: (query) => currentSessionPollMs(query.state.data),
    refetchOnWindowFocus: true,
  });
}

export function useSessionsInRange(range: TimeRange | null, includesNow: boolean) {
  return useQuery({
    queryKey: range ? sessionKeys.range(range) : sessionKeys.ranges,
    queryFn: range ? () => fetchSessionsInRange(range) : skipToken,
    refetchInterval: includesNow ? TODAY_POLL_MS : false,
  });
}

export function useRefreshSessions() {
  const queryClient = useQueryClient();
  return function refreshSessions() {
    return queryClient.invalidateQueries({ queryKey: sessionKeys.all });
  };
}

export function useSessionAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runSessionAction,
    onSuccess: (session) => {
      queryClient.setQueryData(sessionKeys.current, {
        session: isActive(session) ? session : null,
      });
      return queryClient.invalidateQueries({ queryKey: sessionKeys.ranges });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        return queryClient.invalidateQueries({ queryKey: sessionKeys.all });
      }
    },
  });
}

export function useSessionActivities(sessionId: string) {
  return useQuery({
    queryKey: sessionKeys.activities(sessionId),
    queryFn: () => fetchSessionActivities(sessionId),
  });
}
