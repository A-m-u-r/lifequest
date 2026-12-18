ALTER TABLE "challenge_members" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "mode" text DEFAULT 'coop' NOT NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "days" integer DEFAULT 7 NOT NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "target" integer DEFAULT 7 NOT NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "zone" text DEFAULT 'Europe/Moscow' NOT NULL;--> statement-breakpoint
ALTER TABLE "challenges" ADD COLUMN "started_on" text;--> statement-breakpoint
ALTER TABLE "ledger_entries" ADD COLUMN "challenge_id" uuid;--> statement-breakpoint
CREATE INDEX "ledger_challenge" ON "ledger_entries" USING btree ("challenge_id");--> statement-breakpoint
UPDATE challenges AS c
SET started_on = to_char(now() AT TIME ZONE c.zone, 'YYYY-MM-DD')
WHERE (SELECT count(*) FROM challenge_members m WHERE m.challenge_id = c.id AND m.accepted) >= 2;
