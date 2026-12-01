ALTER TABLE `profile` ADD `maintenance_notification_time` text DEFAULT '10:00' NOT NULL;--> statement-breakpoint
ALTER TABLE `profile` ADD `maintenance_notification_next_at` integer;
