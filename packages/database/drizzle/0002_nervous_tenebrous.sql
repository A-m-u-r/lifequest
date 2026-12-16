ALTER TABLE "goals" ALTER COLUMN "deadline" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "goals" ALTER COLUMN "grand_reward" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "goal_id" uuid;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
UPDATE "ledger_entries" AS entry
SET "sphere_id" = goal."sphere_id"
FROM "goal_steps" AS step
JOIN "goals" AS goal ON goal."id" = step."goal_id"
WHERE entry."source" = 'goal-step'
  AND entry."sphere_id" IS NULL
  AND entry."user_id" = step."user_id"
  AND entry."user_id" = goal."user_id"
  AND entry."entry_key" = 'step:' || step."id"::text;
