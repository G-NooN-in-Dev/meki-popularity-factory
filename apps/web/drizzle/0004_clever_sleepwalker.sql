CREATE TYPE "public"."recruitment_member_role" AS ENUM('fixed', 'applied');--> statement-breakpoint
CREATE TABLE "recruitment_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"recruitment_id" integer NOT NULL,
	"employee_id" integer NOT NULL,
	"role" "recruitment_member_role" NOT NULL,
	"seat_order" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recruitment_members_recruitment_employee_uid" UNIQUE("recruitment_id","employee_id"),
	CONSTRAINT "recruitment_members_recruitment_seat_uid" UNIQUE("recruitment_id","seat_order")
);
--> statement-breakpoint
CREATE TABLE "recruitments" (
	"id" serial PRIMARY KEY NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"opens_at" timestamp with time zone NOT NULL,
	"capacity" smallint DEFAULT 8 NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recruitment_members" ADD CONSTRAINT "recruitment_members_recruitment_id_recruitments_id_fk" FOREIGN KEY ("recruitment_id") REFERENCES "public"."recruitments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recruitment_members" ADD CONSTRAINT "recruitment_members_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE no action ON UPDATE no action;