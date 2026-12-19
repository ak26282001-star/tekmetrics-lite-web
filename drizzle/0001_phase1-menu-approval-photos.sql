CREATE TABLE "estimate_links" (
	"id" text PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"job_ids" jsonb NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"revoked_at" text,
	CONSTRAINT "estimate_links_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "estimate_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "job_photos" (
	"id" text PRIMARY KEY NOT NULL,
	"job_id" text NOT NULL,
	"data_url" text NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "job_photos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "menu_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'General' NOT NULL,
	"base_hours" double precision NOT NULL,
	"suv_add_hours" double precision DEFAULT 0 NOT NULL,
	"truck_add_hours" double precision DEFAULT 0 NOT NULL,
	"awd_add_hours" double precision DEFAULT 0 NOT NULL,
	"overlap_group" text DEFAULT '' NOT NULL,
	"overlap_hours" double precision,
	"parts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "menu_jobs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "menu_jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "approval_status" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "approval_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "approval_at" text;--> statement-breakpoint
ALTER TABLE "jobs" ADD COLUMN "inspection" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "estimate_links" ADD CONSTRAINT "estimate_links_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_photos" ADD CONSTRAINT "job_photos_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "estimate_links_vehicle_idx" ON "estimate_links" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "job_photos_job_idx" ON "job_photos" USING btree ("job_id");