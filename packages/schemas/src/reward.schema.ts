import { z } from "zod";

export const rewardInputSchema = z.object({
  title: z.string().min(1).max(120),
  icon: z.string().min(1).max(40),
  cost: z.number().int().min(1),
  pinned: z.boolean(),
  description: z.string().max(500).optional(),
});
export type RewardInput = z.infer<typeof rewardInputSchema>;

export const rewardResponseSchema = rewardInputSchema.extend({
  id: z.string().uuid(),
  affordable: z.boolean(),
});

export const exchangeResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  cost: z.number(),
  date: z.string(),
});

export const claimSchema = z.object({
  exchangeId: z.string().uuid(),
});

export const claimResponseSchema = z.object({
  coupon: exchangeResponseSchema,
  wallet: z.object({ coins: z.number() }),
});

export const streakDaySchema = z.object({
  date: z.string(),
  state: z.enum(["done", "freeze", "rest", "empty"]),
});

export const streakResponseSchema = z.object({
  days: z.array(streakDaySchema),
  canFreeze: z.boolean(),
  yesterday: streakDaySchema.extend({ freezesLeft: z.number() }),
  length: z.number(),
  freezesLeft: z.number(),
  vacationUntil: z.string().nullable().optional(),
  softReturn: z.boolean().optional(),
  reducedLoad: z.boolean().optional(),
});
export type StreakResponse = z.infer<typeof streakResponseSchema>;

export const vacationSchema = z.object({
  days: z.number().int().min(1).max(14),
});

export const notificationsSchema = z.object({
  morning: z.boolean(),
  morningTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  evening: z.boolean(),
  eveningTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
export type Notifications = z.infer<typeof notificationsSchema>;

export const planResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  price: z.number(),
});

export const legalDocumentSchema = z.object({
  title: z.string(),
  paragraphs: z.array(z.string()),
});
export type RewardResponse = z.infer<typeof rewardResponseSchema>;
export type ClaimResponse = z.infer<typeof claimResponseSchema>;
