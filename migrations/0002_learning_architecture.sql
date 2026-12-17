CREATE TABLE `learning_evidence` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`discipline_id` text NOT NULL,
	`assessment_key` text,
	`kind` text NOT NULL,
	`evidence_class` text NOT NULL,
	`level` integer,
	`passed` integer,
	`responses` text DEFAULT '{}' NOT NULL,
	`explanation` text,
	`linked_type` text,
	`linked_id` text,
	`content_revision` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `learning_evidence_user_lesson` ON `learning_evidence` (`user_id`,`lesson_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `learning_goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`goal_type` text NOT NULL,
	`target_id` text NOT NULL,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `learning_goals_user_target` ON `learning_goals` (`user_id`,`goal_type`,`target_id`);--> statement-breakpoint
CREATE TABLE `readiness_overrides` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`kind` text NOT NULL,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `readiness_overrides_user_lesson` ON `readiness_overrides` (`user_id`,`lesson_id`);