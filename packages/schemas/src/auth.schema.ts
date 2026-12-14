import { z } from "zod";

export const userRoleSchema = z.enum(["USER_FREE", "USER_PRO"]);
export const heroIdSchema = z.enum(["NOIR", "ZEFIR", "OWL"]);

export const userResponseSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  role: userRoleSchema,
  heroId: heroIdSchema.nullable().optional(),
  onboardingCompleted: z.boolean(),
});
export type UserResponse = z.infer<typeof userResponseSchema>;

export const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const registrationSchema = credentialsSchema.extend({
  name: z.string().min(2).max(60),
  consent: z.literal(true),
});
export type Registration = z.infer<typeof registrationSchema>;

export const verifySchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = credentialsSchema.extend({
  code: z.string().length(6),
});

export const onboardingSchema = z.object({
  heroId: heroIdSchema,
  spheres: z.array(z.string()).min(1),
  /** Явный список выбранных шаблонов; пустой массив = без стартовых дел. */
  templateIds: z.array(z.string()).default([]),
});

export const heroSelectSchema = z.object({
  heroId: heroIdSchema,
});
export type Onboarding = z.infer<typeof onboardingSchema>;
