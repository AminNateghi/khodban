CREATE TABLE `trips` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vehicle_id` integer DEFAULT 1 NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`status` text DEFAULT 'active' NOT NULL,
	`distance_meters` real DEFAULT 0 NOT NULL,
	`duration_seconds` integer DEFAULT 0 NOT NULL,
	`moving_seconds` integer DEFAULT 0 NOT NULL,
	`stopped_seconds` integer DEFAULT 0 NOT NULL,
	`average_speed_mps` real DEFAULT 0 NOT NULL,
	`max_speed_mps` real DEFAULT 0 NOT NULL,
	`stop_count` integer DEFAULT 0 NOT NULL,
	`sampling_interval_seconds` integer DEFAULT 3 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `trips_status_started_at_idx` ON `trips` (`status`,`started_at`);--> statement-breakpoint
CREATE INDEX `trips_vehicle_started_at_idx` ON `trips` (`vehicle_id`,`started_at`);--> statement-breakpoint
CREATE TABLE `trip_points` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`trip_id` integer NOT NULL,
	`recorded_at` integer NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`speed_mps` real DEFAULT 0 NOT NULL,
	`accuracy_meters` real,
	`altitude_meters` real,
	`heading` real,
	`distance_from_previous_meters` real DEFAULT 0 NOT NULL,
	`delta_seconds` integer DEFAULT 0 NOT NULL,
	`is_moving` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `trip_points_trip_recorded_at_idx` ON `trip_points` (`trip_id`,`recorded_at`);--> statement-breakpoint
ALTER TABLE `profile` ADD `trip_sampling_interval_seconds` integer DEFAULT 3 NOT NULL;