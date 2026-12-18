CREATE TABLE "creation_requests" (
	"user_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"fingerprint" text NOT NULL,
	"result_id" uuid NOT NULL,
	CONSTRAINT "creation_owner_key" UNIQUE("user_id","request_id")
);
--> statement-breakpoint
ALTER TABLE "creation_requests" ADD CONSTRAINT "creation_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;