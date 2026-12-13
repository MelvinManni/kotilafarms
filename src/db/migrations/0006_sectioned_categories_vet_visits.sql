CREATE TABLE "vet_visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"set_id" uuid,
	"overhead" boolean DEFAULT false NOT NULL,
	"date" date NOT NULL,
	"vet_name" text NOT NULL,
	"reason" text,
	"findings" text,
	"cost" bigint,
	"expense_id" uuid,
	CONSTRAINT "vet_visits_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "vet_visits_expense_id_unique" UNIQUE("expense_id"),
	CONSTRAINT "vet_visits_set_or_overhead" CHECK (("vet_visits"."set_id" is not null) <> "vet_visits"."overhead"),
	CONSTRAINT "vet_visits_cost_positive" CHECK ("vet_visits"."cost" is null or "vet_visits"."cost" >= 0)
);
--> statement-breakpoint
ALTER TABLE "sets" ALTER COLUMN "day_old_supplier" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "sets" ALTER COLUMN "day_old_unit_cost" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "vet_visits" ADD CONSTRAINT "vet_visits_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vet_visits" ADD CONSTRAINT "vet_visits_set_id_sets_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."sets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vet_visits" ADD CONSTRAINT "vet_visits_expense_id_expenses_id_fk" FOREIGN KEY ("expense_id") REFERENCES "public"."expenses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vet_visits_date" ON "vet_visits" USING btree ("date");--> statement-breakpoint
CREATE INDEX "vet_visits_set" ON "vet_visits" USING btree ("set_id");--> statement-breakpoint
-- Rename categories Melvin asked for; only where the name is still the old default, so a renamed one is left alone
UPDATE "expense_categories" SET "name" = 'Birds (day-olds)' WHERE "key" = 'day_olds' AND "name" = 'Day-old chicks';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Medicine and vaccines' WHERE "key" = 'drugs' AND "name" = 'Drugs and vaccines';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Transportation' WHERE "key" = 'transport' AND "name" = 'Transport';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Brooding' WHERE "key" = 'brooding' AND "name" = 'Brooding (charcoal, kerosene, fuel)';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Litter' WHERE "key" = 'litter' AND "name" = 'Litter (sawdust)';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Defeathering and gutting' WHERE "key" = 'processing' AND "name" = 'Processing';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Equipment' WHERE "key" = 'equipment' AND "name" = 'Equipment and structures';--> statement-breakpoint
UPDATE "expense_categories" SET "name" = 'Misc' WHERE "key" = 'other' AND "name" = 'Other';--> statement-breakpoint
-- The new Vet visits category, owned by the first owner; a blank database with no owner yet gets none here (pnpm db:setup / insertReferenceData adds it on start)
INSERT INTO "expense_categories" ("client_id", "created_by", "key", "name", "is_capital_eligible")
SELECT gen_random_uuid(), "first_owner"."id", 'vet', 'Vet visits', false
FROM (SELECT "id" FROM "users" WHERE "role" = 'owner' ORDER BY "created_at" LIMIT 1) AS "first_owner"
ON CONFLICT ("key") DO NOTHING;