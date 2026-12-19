import { z } from "zod";
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (s) =>
      !Number.isNaN(Date.parse(s)) &&
      new Date(s).toISOString().slice(0, 10) === s,
  );
export const amount = z.number().int().nonnegative().max(1000000000000);
export const ruleSchema = z.object({
  id: z.string().min(1).max(100),
  ein: z.string().regex(/^\d{9}$/),
  cents: amount.refine((n) => n > 0),
  start: dateSchema,
  end: dateSchema,
  frequency: z.enum(["once", "monthly", "quarterly", "annual"]),
});
export const planSchema = z.object({
  goal: amount,
  reserve: amount,
  balance: amount,
  asOf: dateSchema,
  rules: z.array(ruleSchema).max(100),
});
export const workspaceSchema = z.object({
  balance: amount,
  asOf: dateSchema,
  reserve: amount,
  goal: amount,
  sponsor: z.string().max(100),
  interests: z.array(z.string().max(100)).max(30),
  selected: z.array(z.string().regex(/^\d{9}$/)).max(100),
  rules: z.array(ruleSchema).max(100),
  grants: z
    .array(
      z.object({
        id: z.string().max(200),
        ruleId: z.string().max(100),
        ein: z.string().regex(/^\d{9}$/),
        cents: amount,
        date: dateSchema,
        frequency: z.enum(["once", "monthly", "quarterly", "annual"]),
        status: z.enum([
          "planned",
          "recommended",
          "approved",
          "disbursed",
          "skipped",
          "cancelled",
        ]),
        notes: z.string().max(2000).optional(),
      }),
    )
    .max(10000),
  saved: z.array(z.string()).max(1000),
  theme: z.enum(["light", "dark"]),
  offset: z.number(),
  notifications: z.record(z.string(), z.string()),
  onboarded: z.boolean(),
});
