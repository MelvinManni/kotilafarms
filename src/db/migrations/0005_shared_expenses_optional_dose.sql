ALTER TABLE "health_records" ALTER COLUMN "dose" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "split_group_id" uuid;--> statement-breakpoint
CREATE INDEX "expenses_split_group" ON "expenses" USING btree ("split_group_id");