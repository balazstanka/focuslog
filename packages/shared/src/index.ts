import { z } from "zod";

export const PROTOCOL_VERSION = 1;

export const HealthResponseSchema = z.object({
  ok: z.boolean(),
  protocol: z.number().int().positive(),
});

export const CurrentUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
});

export const SetPasswordRequestSchema = z.object({
  newPassword: z.string().min(8).max(128),
});

export const PasswordStatusSchema = z.object({
  hasPassword: z.boolean(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export type CurrentUser = z.infer<typeof CurrentUserSchema>;

export type SetPasswordRequest = z.infer<typeof SetPasswordRequestSchema>;

export type PasswordStatus = z.infer<typeof PasswordStatusSchema>;

export const UserRoleSchema = z.enum(["user", "admin"]);

export const AuthSessionSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    role: UserRoleSchema,
  }),
});

export const SetUserRoleRequestSchema = z.object({
  userId: z.string().min(1),
  role: UserRoleSchema,
});

export const ManagedUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: UserRoleSchema,
  banned: z.boolean(),
});

export const ManagedUserListSchema = z.object({
  users: z.array(ManagedUserSchema),
  total: z.number().int().nonnegative(),
});

export const RegistrationSchema = z.object({
  isOpen: z.boolean(),
});

export type UserRole = z.infer<typeof UserRoleSchema>;

export type AuthSession = z.infer<typeof AuthSessionSchema>;

export type SetUserRoleRequest = z.infer<typeof SetUserRoleRequestSchema>;

export type ManagedUser = z.infer<typeof ManagedUserSchema>;

export type ManagedUserList = z.infer<typeof ManagedUserListSchema>;

export type Registration = z.infer<typeof RegistrationSchema>;

const EpochMsSchema = z.number().int().positive();

const MIN_SESSION_DURATION_MS = 60_000;
const MAX_SESSION_DURATION_MS = 4 * 60 * 60_000;
const MAX_SESSION_RANGE_MS = 31 * 24 * 60 * 60_000;

export const SessionStatusSchema = z.enum(["running", "paused", "finished", "cancelled"]);

export const SessionKindSchema = z.enum(["work", "break"]);

export const SessionPauseSchema = z.object({
  startedAt: EpochMsSchema,
  endedAt: EpochMsSchema.nullable(),
});

export const FocusSessionSchema = z.object({
  id: z.string(),
  kind: SessionKindSchema,
  status: SessionStatusSchema,
  startedAt: EpochMsSchema,
  plannedEndAt: EpochMsSchema,
  endedAt: EpochMsSchema.nullable(),
  recordingDeviceId: z.string().nullable(),
  pauses: z.array(SessionPauseSchema),
});

export const StartSessionRequestSchema = z
  .object({
    kind: SessionKindSchema,
    durationMs: z.number().int().min(MIN_SESSION_DURATION_MS).max(MAX_SESSION_DURATION_MS),
    deviceId: z.string().min(1).nullable(),
  })
  .refine((request) => request.kind === "work" || request.deviceId === null, {
    message: "A break can't be recorded",
    path: ["deviceId"],
  });

export const SessionRangeQuerySchema = z
  .object({
    from: z.coerce.number().int().positive(),
    to: z.coerce.number().int().positive(),
  })
  .refine((range) => range.to > range.from, { message: "to must be after from", path: ["to"] })
  .refine((range) => range.to - range.from <= MAX_SESSION_RANGE_MS, {
    message: "The range can be at most 31 days",
    path: ["to"],
  });

export const ActivityLimitQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(500).default(100),
});

export const SessionIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const CurrentSessionResponseSchema = z.object({
  session: FocusSessionSchema.nullable(),
});

export const SessionListResponseSchema = z.object({
  sessions: z.array(FocusSessionSchema),
});

export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export type SessionKind = z.infer<typeof SessionKindSchema>;

export type SessionRangeQuery = z.infer<typeof SessionRangeQuerySchema>;

export type SessionPause = z.infer<typeof SessionPauseSchema>;

export type FocusSession = z.infer<typeof FocusSessionSchema>;

export type StartSessionRequest = z.infer<typeof StartSessionRequestSchema>;

export type SessionIdParams = z.infer<typeof SessionIdParamsSchema>;

export type CurrentSessionResponse = z.infer<typeof CurrentSessionResponseSchema>;

export type SessionListResponse = z.infer<typeof SessionListResponseSchema>;

const DeviceNameSchema = z.string().trim().min(1).max(64);

export const DeviceSchema = z.object({
  id: z.string(),
  name: z.string(),
  platform: z.string().nullable(),
  lastSeenAt: EpochMsSchema.nullable(),
  isOnline: z.boolean(),
});

export const DeviceListResponseSchema = z.object({
  devices: z.array(DeviceSchema),
});

export const DeviceIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const CreateDeviceRequestSchema = z.object({
  name: DeviceNameSchema,
});

export const RenameDeviceRequestSchema = z.object({
  name: DeviceNameSchema,
});

export const CreateDeviceResponseSchema = z.object({
  device: DeviceSchema,
  apiKey: z.string(),
});

export type Device = z.infer<typeof DeviceSchema>;

export type DeviceListResponse = z.infer<typeof DeviceListResponseSchema>;

export type CreateDeviceRequest = z.infer<typeof CreateDeviceRequestSchema>;

export type RenameDeviceRequest = z.infer<typeof RenameDeviceRequestSchema>;

export type CreateDeviceResponse = z.infer<typeof CreateDeviceResponseSchema>;

export const TrackerSessionSchema = z.object({
  id: z.string(),
  status: SessionStatusSchema,
  startedAt: EpochMsSchema,
  plannedEndAt: EpochMsSchema,
});

export const HandshakeRequestSchema = z.object({
  protocolVersion: z.number().int().positive(),
  platform: z.string().min(1).max(64),
});

export const HeartbeatResponseSchema = z.object({
  serverTime: EpochMsSchema,
  session: TrackerSessionSchema.nullable(),
});

export const HandshakeResponseSchema = HeartbeatResponseSchema.extend({
  deviceId: z.string(),
});

export const MAX_APP_NAME_LENGTH = 256;
export const MAX_TITLE_LENGTH = 1024;
const MAX_ACTIVITY_BATCH_SIZE = 1000;

export const ActivitySchema = z
  .object({
    id: z.uuid(),
    startedAt: EpochMsSchema,
    endedAt: EpochMsSchema,
    appName: z.string().min(1).max(MAX_APP_NAME_LENGTH),
    title: z.string().max(MAX_TITLE_LENGTH),
  })
  .refine((activity) => activity.endedAt >= activity.startedAt, {
    message: "endedAt must not be before startedAt",
    path: ["endedAt"],
  });

export const ActivityBatchSchema = z.object({
  sessionId: z.string().min(1),
  activities: z.array(ActivitySchema).min(1).max(MAX_ACTIVITY_BATCH_SIZE),
});

export const ActivityBatchResponseSchema = z.object({
  stored: z.number().int().nonnegative(),
});

export const AuthProvidersSchema = z.object({
  github: z.boolean(),
});

export const SessionWithActivitiesSchema = FocusSessionSchema.extend({
  activities: z.array(ActivitySchema),
});

export type TrackerSession = z.infer<typeof TrackerSessionSchema>;

export type HandshakeRequest = z.infer<typeof HandshakeRequestSchema>;

export type HandshakeResponse = z.infer<typeof HandshakeResponseSchema>;

export type HeartbeatResponse = z.infer<typeof HeartbeatResponseSchema>;

export type Activity = z.infer<typeof ActivitySchema>;

export type ActivityBatch = z.infer<typeof ActivityBatchSchema>;

export type ActivityBatchResponse = z.infer<typeof ActivityBatchResponseSchema>;

export type AuthProviders = z.infer<typeof AuthProvidersSchema>;

export type SessionWithActivities = z.infer<typeof SessionWithActivitiesSchema>;
