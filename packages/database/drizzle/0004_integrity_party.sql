CREATE TABLE "challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" uuid NOT NULL,
	"title" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "friendships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sender" uuid NOT NULL,
	"recipient" uuid NOT NULL,
	"pair" text NOT NULL,
	"accepted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "friendships_pair_unique" UNIQUE("pair")
);
--> statement-breakpoint
CREATE TABLE "challenge_members" (
	"challenge_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"accepted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "challenge_members_challenge_id_user_id_pk" PRIMARY KEY("challenge_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_owner_users_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_sender_users_id_fk" FOREIGN KEY ("sender") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_recipient_users_id_fk" FOREIGN KEY ("recipient") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_members" ADD CONSTRAINT "challenge_members_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_members" ADD CONSTRAINT "challenge_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "members_user" ON "challenge_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "goalsteps_lookup" ON "goal_steps" USING btree ("goal_id");--> statement-breakpoint
CREATE INDEX "goals_lookup" ON "goals" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ledger_owner_date" ON "ledger_entries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "rewardexchanges_lookup" ON "reward_exchanges" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tasks_lookup" ON "tasks" USING btree ("user_id","kind","date");--> statement-breakpoint
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_owner_key" UNIQUE("user_id","entry_key");