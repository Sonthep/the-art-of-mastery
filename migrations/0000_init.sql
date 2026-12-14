CREATE TABLE `bookmarks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookmarks_user_target` ON `bookmarks` (`user_id`,`target_type`,`target_id`);--> statement-breakpoint
CREATE TABLE `custom_knowledge_edges` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`source_ref` text NOT NULL,
	`target_ref` text NOT NULL,
	`relation` text DEFAULT 'related' NOT NULL,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `custom_knowledge_edges_user_source` ON `custom_knowledge_edges` (`user_id`,`source_ref`);--> statement-breakpoint
CREATE INDEX `custom_knowledge_edges_user_target` ON `custom_knowledge_edges` (`user_id`,`target_ref`);--> statement-breakpoint
CREATE TABLE `custom_knowledge_nodes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`label` text NOT NULL,
	`category` text NOT NULL,
	`summary` text,
	`body` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`discipline_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `custom_knowledge_nodes_user` ON `custom_knowledge_nodes` (`user_id`,`category`);--> statement-breakpoint
CREATE TABLE `exercise_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`submission_id` text NOT NULL,
	`user_id` text NOT NULL,
	`revision_number` integer NOT NULL,
	`answer` text NOT NULL,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`submission_id`) REFERENCES `exercise_submissions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exercise_revisions_submission_number` ON `exercise_revisions` (`submission_id`,`revision_number`);--> statement-breakpoint
CREATE TABLE `exercise_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`lesson_id` text,
	`discipline_id` text,
	`session_id` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`answer` text DEFAULT '' NOT NULL,
	`observations` text,
	`real_world_application` text,
	`evidence` text,
	`self_score` integer,
	`self_evaluation` text,
	`revision_count` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`submitted_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `exercise_submissions_user_exercise` ON `exercise_submissions` (`user_id`,`exercise_id`);--> statement-breakpoint
CREATE INDEX `exercise_submissions_user_updated` ON `exercise_submissions` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `highlights` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`text` text NOT NULL,
	`note` text,
	`color` text DEFAULT 'gold' NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `highlights_user_lesson` ON `highlights` (`user_id`,`lesson_id`);--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`entry_type` text NOT NULL,
	`title` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`tags` text DEFAULT '[]' NOT NULL,
	`discipline_id` text,
	`lesson_id` text,
	`exercise_id` text,
	`concept_id` text,
	`entry_date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `journal_entries_user_date` ON `journal_entries` (`user_id`,`entry_date`);--> statement-breakpoint
CREATE INDEX `journal_entries_user_type` ON `journal_entries` (`user_id`,`entry_type`);--> statement-breakpoint
CREATE TABLE `lesson_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`discipline_id` text NOT NULL,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`progress_percent` integer DEFAULT 0 NOT NULL,
	`time_spent_seconds` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`completed_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lesson_progress_user_lesson` ON `lesson_progress` (`user_id`,`lesson_id`);--> statement-breakpoint
CREATE INDEX `lesson_progress_user_status` ON `lesson_progress` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `lesson_progress_user_last_read` ON `lesson_progress` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `mastery_assessments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`discipline_id` text NOT NULL,
	`skill_key` text NOT NULL,
	`level` integer NOT NULL,
	`self_assessment` text,
	`practical_performance` text,
	`real_world_applications` text,
	`weaknesses` text,
	`improvement_plan` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `mastery_assessments_user_skill` ON `mastery_assessments` (`user_id`,`skill_key`,`created_at`);--> statement-breakpoint
CREATE INDEX `mastery_assessments_user_discipline` ON `mastery_assessments` (`user_id`,`discipline_id`);--> statement-breakpoint
CREATE TABLE `mastery_evidence` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`assessment_id` text,
	`discipline_id` text NOT NULL,
	`skill_key` text NOT NULL,
	`evidence_type` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`linked_type` text,
	`linked_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`assessment_id`) REFERENCES `mastery_assessments`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `mastery_evidence_user_skill` ON `mastery_evidence` (`user_id`,`skill_key`);--> statement-breakpoint
CREATE TABLE `milestones` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`milestone_type` text DEFAULT 'manual' NOT NULL,
	`metric_key` text,
	`achieved_at` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `milestones_user_achieved` ON `milestones` (`user_id`,`achieved_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `milestones_user_metric` ON `milestones` (`user_id`,`metric_key`);--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`lesson_id` text,
	`discipline_id` text,
	`title` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`tags` text DEFAULT '[]' NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notes_user_updated` ON `notes` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE INDEX `notes_user_lesson` ON `notes` (`user_id`,`lesson_id`);--> statement-breakpoint
CREATE TABLE `personal_references` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`author` text,
	`publication_year` integer,
	`source_type` text NOT NULL,
	`url` text,
	`doi` text,
	`isbn` text,
	`verification_status` text DEFAULT 'unverified' NOT NULL,
	`related_lessons` text DEFAULT '[]' NOT NULL,
	`notes` text,
	`reading_status` text DEFAULT 'to_read' NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `personal_references_user_updated` ON `personal_references` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `portfolio_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`discipline_id` text,
	`status` text DEFAULT 'in_progress' NOT NULL,
	`current_version` integer DEFAULT 1 NOT NULL,
	`self_score` integer,
	`self_assessment` text,
	`notes` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `portfolio_items_user_updated` ON `portfolio_items` (`user_id`,`updated_at`);--> statement-breakpoint
CREATE TABLE `portfolio_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text NOT NULL,
	`user_id` text NOT NULL,
	`version_number` integer NOT NULL,
	`content` text NOT NULL,
	`change_note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `portfolio_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_versions_item_number` ON `portfolio_versions` (`item_id`,`version_number`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`display_name` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_email_unique` ON `profiles` (`email`);--> statement-breakpoint
CREATE TABLE `review_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`lesson_id` text,
	`discipline_id` text,
	`source_key` text,
	`prompt` text NOT NULL,
	`answer` text,
	`step_index` integer DEFAULT 0 NOT NULL,
	`interval_days` integer DEFAULT 1 NOT NULL,
	`due_date` text NOT NULL,
	`review_count` integer DEFAULT 0 NOT NULL,
	`lapses` integer DEFAULT 0 NOT NULL,
	`suspended` integer DEFAULT false NOT NULL,
	`last_reviewed_at` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `review_cards_user_due` ON `review_cards` (`user_id`,`suspended`,`due_date`);--> statement-breakpoint
CREATE UNIQUE INDEX `review_cards_user_source` ON `review_cards` (`user_id`,`source_key`);--> statement-breakpoint
CREATE TABLE `review_history` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text NOT NULL,
	`user_id` text NOT NULL,
	`rating` text NOT NULL,
	`previous_step` integer NOT NULL,
	`new_step` integer NOT NULL,
	`previous_interval` integer NOT NULL,
	`new_interval` integer NOT NULL,
	`due_date_after` text NOT NULL,
	`local_date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `review_cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `review_history_user_date` ON `review_history` (`user_id`,`local_date`);--> statement-breakpoint
CREATE INDEX `review_history_card` ON `review_history` (`card_id`);--> statement-breakpoint
CREATE TABLE `settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`theme` text DEFAULT 'dark' NOT NULL,
	`language` text DEFAULT 'th' NOT NULL,
	`timezone` text DEFAULT 'Asia/Bangkok' NOT NULL,
	`daily_target_minutes` integer DEFAULT 60 NOT NULL,
	`review_intervals` text DEFAULT '[1,3,7,14,30,60,90,180]' NOT NULL,
	`training_template` text NOT NULL,
	`rest_days` text DEFAULT '[]' NOT NULL,
	`reading_font_size` integer DEFAULT 18 NOT NULL,
	`reading_width` text DEFAULT 'medium' NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `training_plan_items` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`user_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`discipline_id` text,
	`lesson_id` text,
	`exercise_id` text,
	`planned_minutes` integer DEFAULT 0 NOT NULL,
	`actual_minutes` integer,
	`scheduled_time` text,
	`completed` integer DEFAULT false NOT NULL,
	`completed_at` text,
	FOREIGN KEY (`plan_id`) REFERENCES `training_plans`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `training_plan_items_plan` ON `training_plan_items` (`plan_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `training_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`plan_date` text,
	`title` text NOT NULL,
	`target_minutes` integer DEFAULT 60 NOT NULL,
	`is_rest_day` integer DEFAULT false NOT NULL,
	`is_template` integer DEFAULT false NOT NULL,
	`recurrence` text DEFAULT 'none' NOT NULL,
	`recurrence_days` text DEFAULT '[]' NOT NULL,
	`source_template_id` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `training_plans_user_date` ON `training_plans` (`user_id`,`plan_date`);--> statement-breakpoint
CREATE INDEX `training_plans_user_template` ON `training_plans` (`user_id`,`is_template`);--> statement-breakpoint
CREATE TABLE `training_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`training_type` text NOT NULL,
	`title` text NOT NULL,
	`discipline_id` text,
	`lesson_id` text,
	`exercise_id` text,
	`plan_item_id` text,
	`status` text DEFAULT 'active' NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`duration_seconds` integer DEFAULT 0 NOT NULL,
	`observations` text,
	`self_rating` integer,
	`local_date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `training_sessions_user_date` ON `training_sessions` (`user_id`,`local_date`);--> statement-breakpoint
CREATE INDEX `training_sessions_user_status` ON `training_sessions` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `training_sessions_user_discipline` ON `training_sessions` (`user_id`,`discipline_id`);