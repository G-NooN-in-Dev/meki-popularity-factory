ALTER TABLE "recruitments" RENAME TO "recruitment";--> statement-breakpoint
ALTER TABLE "recruitment_members" RENAME CONSTRAINT "recruitment_members_recruitment_id_recruitments_id_fk" TO "recruitment_members_recruitment_id_recruitment_id_fk";
