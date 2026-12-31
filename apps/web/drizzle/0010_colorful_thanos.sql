ALTER TABLE "recruitment_results" ADD COLUMN "starts_at" timestamp with time zone;--> statement-breakpoint
UPDATE "recruitment_results" SET "starts_at" = "settled_at" WHERE "starts_at" IS NULL;--> statement-breakpoint
ALTER TABLE "recruitment_results" ALTER COLUMN "starts_at" SET NOT NULL;
