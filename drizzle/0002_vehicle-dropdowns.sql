ALTER TABLE "vehicles" ADD COLUMN IF NOT EXISTS "drivetrain" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN IF NOT EXISTS "vehicle_class" text DEFAULT '' NOT NULL;
