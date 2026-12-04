CREATE TABLE "employees" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"star" smallint DEFAULT 0 NOT NULL,
	"is_retired" boolean DEFAULT false NOT NULL,
	"is_absent" boolean DEFAULT false NOT NULL
);
