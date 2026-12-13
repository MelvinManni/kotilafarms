ALTER TABLE "feed_purchases" ALTER COLUMN "supplier" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "health_records" ALTER COLUMN "reason" DROP NOT NULL;--> statement-breakpoint
-- Blanks saved while the columns were required become null
UPDATE "feed_purchases" SET "supplier" = NULL WHERE btrim("supplier") = '';--> statement-breakpoint
UPDATE "health_records" SET "reason" = NULL WHERE btrim("reason") = '';
