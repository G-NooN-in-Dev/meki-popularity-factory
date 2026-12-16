ALTER TABLE "employees" ADD COLUMN "list_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "employees" SET "list_order" = "id";
