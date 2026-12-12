import "dotenv/config";
import { z } from "zod";

const OptionalTextSchema = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const EnvSchema = z.object({
  FOCUSLOG_SERVER: OptionalTextSchema,
  FOCUSLOG_API_KEY: OptionalTextSchema,
});

export const env = EnvSchema.parse(process.env);
