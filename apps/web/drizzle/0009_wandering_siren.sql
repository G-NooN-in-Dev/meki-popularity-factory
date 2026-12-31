CREATE TABLE "recruitment_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"recruitment_id" integer NOT NULL,
	"employee_id" integer NOT NULL,
	"role" "recruitment_member_role" NOT NULL,
	"settled_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recruitment_results_recruitment_employee_uid" UNIQUE("recruitment_id","employee_id")
);
--> statement-breakpoint
ALTER TABLE "recruitment_results" ADD CONSTRAINT "recruitment_results_employee_id_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."employees"("id") ON DELETE no action ON UPDATE no action;