ALTER TABLE `profile` ADD `maintenance_notifications_enabled` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `profile` ADD `maintenance_notification_interval_days` integer DEFAULT 4 NOT NULL;
