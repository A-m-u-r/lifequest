import { z } from "zod";

export const heroStateSchema = z.enum([
  "idle",
  "happy",
  "level_up",
  "support",
  "sleep",
]);

export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export const taskKindSchema = z.enum(["quest", "habit"]);

/** Ответ героя с прогрессом и реакцией. */
export const heroResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string(),
  description: z.string(),
  level: z.number(),
  xp: z.number(),
  xpToNext: z.number(),
  stats: z.array(
    z.object({ label: z.string(), value: z.number(), max: z.number() }),
  ),
  state: heroStateSchema,
  quote: z.string(),
  weekly: z.object({
    completed: z.number(),
    regularity: z.number(),
    xp: z.number(),
  }),
});
export type HeroResponse = z.infer<typeof heroResponseSchema>;

const taskFields = z.object({
  title: z.string().min(1).max(120),
  kind: taskKindSchema,
  difficulty: difficultySchema,
  xpReward: z.number().int().min(1).max(100).optional(),
  sphereId: z.string().optional(),
  goalId: z.string().uuid().nullable().optional(),
  templateId: z.string().optional(),
  date: z.string().date().optional(),
  weekdays: z.array(z.number().int().min(0).max(6)).optional(),
});
export const taskInputSchema = taskFields.refine(
  (t) =>
    t.kind !== "habit" ||
    (t.weekdays?.length && new Set(t.weekdays).size === t.weekdays.length),
  { path: ["weekdays"], message: "Выбери дни привычки без повторов" },
);
export type TaskInput = z.infer<typeof taskInputSchema>;

export const taskResponseSchema = taskFields.extend({
  id: z.string().uuid(),
  done: z.boolean(),
  xpReward: z.number(),
});
export type TaskResponse = z.infer<typeof taskResponseSchema>;

export const todayQuerySchema = z.object({
  date: z.string().date().optional(),
});

export const rewardForTodaySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  icon: z.string(),
  cost: z.number(),
  pinned: z.boolean(),
  description: z.string().nullable().optional(),
  affordable: z.boolean(),
});

export const todayResponseSchema = z.object({
  items: z.array(taskResponseSchema),
  doneCount: z.number(),
  total: z.number(),
  goalOfTheWeek: rewardForTodaySchema.nullable().optional(),
  dailyTarget: z.number().nullable().optional(),
});
export type TodayResponse = z.infer<typeof todayResponseSchema>;

export const doneToggleSchema = z.object({
  done: z.boolean(),
  date: z.string().date().optional(),
});

export const completionResponseSchema = z.object({
  task: taskResponseSchema,
  wallet: z.object({ coins: z.number() }),
  hero: heroResponseSchema,
  levelUp: z
    .object({ level: z.number(), xp: z.number(), coins: z.number() })
    .nullable()
    .optional(),
  earned: z.object({ xp: z.number(), coins: z.number() }).optional(),
  dayComplete: z.boolean().optional(),
  coinsToReward: z.number().nullable().optional(),
});
export type CompletionResponse = z.infer<typeof completionResponseSchema>;

export const goalInputSchema = z.object({
  title: z.string().min(1).max(120),
  deadline: z.string().date().optional(),
  sphereId: z.string().min(1),
  grandReward: z.string().min(1).max(120).optional(),
});
export type GoalInput = z.infer<typeof goalInputSchema>;

export const stepInputSchema = z.object({
  title: z.string().min(1).max(120),
  xpReward: z.number().int().min(1),
});

export const goalStepResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  xpReward: z.number(),
  done: z.boolean(),
});

export const goalResponseSchema = goalInputSchema.extend({
  id: z.string().uuid(),
  progress: z.number(),
  steps: z.array(goalStepResponseSchema),
});
export type GoalResponse = z.infer<typeof goalResponseSchema>;

export const stepDoneSchema = z.object({
  done: z.boolean(),
});
export type StepInput = z.infer<typeof stepInputSchema>;
