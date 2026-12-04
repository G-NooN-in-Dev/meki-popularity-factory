CREATE TYPE "public"."employee_status" AS ENUM('active', 'absent', 'retired');--> statement-breakpoint
ALTER TABLE "employees" ADD COLUMN "status" "employee_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "employees" ADD COLUMN "status_reason" varchar(500) DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE "employees" SET "status" = 'retired' WHERE "is_retired" = true;--> statement-breakpoint
UPDATE "employees" SET "status" = 'absent' WHERE "is_absent" = true AND "is_retired" = false;--> statement-breakpoint
ALTER TABLE "employees" DROP COLUMN "is_retired";--> statement-breakpoint
ALTER TABLE "employees" DROP COLUMN "is_absent";
