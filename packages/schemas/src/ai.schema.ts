import { z } from "zod";
import {
  difficultySchema,
  goalInputSchema,
  taskKindSchema,
} from "./quest.schema";

export const aiSphereSchema = z.enum([
  "health",
  "study",
  "work",
  "finance",
  "rest",
  "growth",
]);
export const aiFrequencySchema = z.enum([
  "daily",
  "weekdays",
  "three_per_week",
  "weekly",
]);
const suggestionSchema = z.object({
  title: z.string().trim().min(1).max(120),
  difficulty: difficultySchema,
  xpReward: z.number().int().min(5).max(100),
});
export const aiHabitSchema = suggestionSchema.extend({
  frequency: aiFrequencySchema,
});
export const aiGoalPlanSchema = z.object({
  sphereId: aiSphereSchema,
  steps: z.array(suggestionSchema).max(5),
  habits: z.array(aiHabitSchema).max(2),
});
export const aiGoalPlanRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  sphereId: aiSphereSchema.optional(),
  existingSteps: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  existingHabits: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
});
export const aiTaskEstimateRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  kind: taskKindSchema,
  goalTitle: z.string().trim().min(1).max(120).optional(),
});
export const aiTaskEstimateSchema = z.object({
  difficulty: difficultySchema,
  xpReward: z.number().int().min(5).max(100),
  sphereId: aiSphereSchema,
});
export const createGoalWithPlanSchema = goalInputSchema.extend({
  plan: aiGoalPlanSchema,
});
export type AiGoalPlan = z.infer<typeof aiGoalPlanSchema>;
export type AiTaskEstimate = z.infer<typeof aiTaskEstimateSchema>;
