CREATE TABLE `approvals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`episodeId` int NOT NULL,
	`gate` varchar(80) NOT NULL,
	`decision` varchar(48) NOT NULL DEFAULT 'pending',
	`reviewer` varchar(120) NOT NULL DEFAULT 'Human review required',
	`notes` text,
	`decidedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `approvals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `assets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`episodeId` int,
	`name` varchar(180) NOT NULL,
	`type` varchar(60) NOT NULL,
	`version` varchar(40) NOT NULL DEFAULT 'v1',
	`source` varchar(120) NOT NULL,
	`provider` varchar(120),
	`model` varchar(120),
	`promptHash` varchar(120),
	`provenanceStatus` varchar(48) NOT NULL DEFAULT 'recorded',
	`rightsStatus` varchar(48) NOT NULL DEFAULT 'review_required',
	`reviewStatus` varchar(48) NOT NULL DEFAULT 'briefed',
	`storageKey` varchar(255),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `assets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audiencePosts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`episodeId` int NOT NULL,
	`platform` varchar(80) NOT NULL,
	`postDate` varchar(32) NOT NULL,
	`status` varchar(48) NOT NULL DEFAULT 'planned',
	`hypothesis` text NOT NULL,
	`views` int NOT NULL DEFAULT 0,
	`retention` int NOT NULL DEFAULT 0,
	`ctr` int NOT NULL DEFAULT 0,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audiencePosts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `episodes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`episodeNumber` int NOT NULL,
	`runtimeSeconds` int NOT NULL DEFAULT 60,
	`synopsis` text NOT NULL,
	`scriptVersion` varchar(60) NOT NULL DEFAULT 'script-v0.1',
	`status` varchar(48) NOT NULL DEFAULT 'development',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `episodes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `generationJobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shotId` int NOT NULL,
	`provider` varchar(120) NOT NULL,
	`model` varchar(120) NOT NULL,
	`requestJson` text NOT NULL,
	`status` varchar(48) NOT NULL DEFAULT 'queued_demo',
	`attempts` int NOT NULL DEFAULT 0,
	`errorMessage` text,
	`demo` int NOT NULL DEFAULT 1,
	`startedAt` timestamp,
	`finishedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `generationJobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(180) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`logline` text NOT NULL,
	`format` varchar(80) NOT NULL,
	`audience` varchar(180) NOT NULL,
	`status` varchar(48) NOT NULL DEFAULT 'idea',
	`seasonPlan` varchar(120),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`),
	CONSTRAINT `projects_slug_idx` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `providerRegistry` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`capability` varchar(120) NOT NULL,
	`accessStatus` varchar(48) NOT NULL,
	`pricingStatus` varchar(48) NOT NULL,
	`rightsStatus` varchar(48) NOT NULL,
	`notes` text NOT NULL,
	`lastChecked` varchar(40) NOT NULL,
	CONSTRAINT `providerRegistry_id` PRIMARY KEY(`id`),
	CONSTRAINT `provider_name_idx` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `qaReviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`episodeId` int NOT NULL,
	`scope` varchar(80) NOT NULL,
	`checklistJson` text NOT NULL,
	`decision` varchar(48) NOT NULL DEFAULT 'needs_human',
	`issues` text,
	`reviewer` varchar(120) NOT NULL DEFAULT 'CALYVERNE review desk',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `qaReviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `releasePackages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`episodeId` int NOT NULL,
	`masterStatus` varchar(48) NOT NULL DEFAULT 'blocked',
	`thumbnailStatus` varchar(48) NOT NULL DEFAULT 'missing',
	`captionsStatus` varchar(48) NOT NULL DEFAULT 'missing',
	`creditsStatus` varchar(48) NOT NULL DEFAULT 'missing',
	`disclosureStatus` varchar(48) NOT NULL DEFAULT 'required',
	`platformChecklistJson` text NOT NULL,
	`releaseStatus` varchar(48) NOT NULL DEFAULT 'human_gate',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `releasePackages_id` PRIMARY KEY(`id`),
	CONSTRAINT `release_episode_idx` UNIQUE(`episodeId`)
);
--> statement-breakpoint
CREATE TABLE `rightsRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assetId` int,
	`source` varchar(180) NOT NULL,
	`license` varchar(180) NOT NULL,
	`commercialUse` varchar(60) NOT NULL DEFAULT 'review_required',
	`evidence` text,
	`status` varchar(48) NOT NULL DEFAULT 'review_required',
	`attribution` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rightsRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sequences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`episodeId` int NOT NULL,
	`name` varchar(180) NOT NULL,
	`orderIndex` int NOT NULL,
	`purpose` text NOT NULL,
	`location` varchar(160) NOT NULL,
	`continuityNote` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sequences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`episodeId` int NOT NULL,
	`sequenceId` int,
	`shotCode` varchar(30) NOT NULL,
	`shotOrder` int NOT NULL,
	`durationSeconds` int NOT NULL DEFAULT 5,
	`shotType` varchar(80) NOT NULL,
	`cameraMotion` varchar(120) NOT NULL,
	`action` text NOT NULL,
	`dialogue` text,
	`visualMode` varchar(80) NOT NULL DEFAULT 'illustrated still + camera motion',
	`prompt` text,
	`providerPreference` varchar(100) NOT NULL DEFAULT 'mock-studio',
	`status` varchar(48) NOT NULL DEFAULT 'planned',
	`selectedAssetId` int,
	`reviewNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shots_id` PRIMARY KEY(`id`),
	CONSTRAINT `shots_episode_code_idx` UNIQUE(`episodeId`,`shotCode`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` varchar(32) NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `approvals` ADD CONSTRAINT `approvals_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assets` ADD CONSTRAINT `assets_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `assets` ADD CONSTRAINT `assets_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `audiencePosts` ADD CONSTRAINT `audiencePosts_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `episodes` ADD CONSTRAINT `episodes_projectId_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `generationJobs` ADD CONSTRAINT `generationJobs_shotId_shots_id_fk` FOREIGN KEY (`shotId`) REFERENCES `shots`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `qaReviews` ADD CONSTRAINT `qaReviews_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `releasePackages` ADD CONSTRAINT `releasePackages_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `rightsRecords` ADD CONSTRAINT `rightsRecords_assetId_assets_id_fk` FOREIGN KEY (`assetId`) REFERENCES `assets`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sequences` ADD CONSTRAINT `sequences_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `shots` ADD CONSTRAINT `shots_episodeId_episodes_id_fk` FOREIGN KEY (`episodeId`) REFERENCES `episodes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `shots` ADD CONSTRAINT `shots_sequenceId_sequences_id_fk` FOREIGN KEY (`sequenceId`) REFERENCES `sequences`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `approvals_episode_idx` ON `approvals` (`episodeId`);--> statement-breakpoint
CREATE INDEX `assets_project_idx` ON `assets` (`projectId`);--> statement-breakpoint
CREATE INDEX `assets_episode_idx` ON `assets` (`episodeId`);--> statement-breakpoint
CREATE INDEX `audience_episode_idx` ON `audiencePosts` (`episodeId`);--> statement-breakpoint
CREATE INDEX `episodes_project_idx` ON `episodes` (`projectId`);--> statement-breakpoint
CREATE INDEX `jobs_shot_idx` ON `generationJobs` (`shotId`);--> statement-breakpoint
CREATE INDEX `qa_episode_idx` ON `qaReviews` (`episodeId`);--> statement-breakpoint
CREATE INDEX `rights_asset_idx` ON `rightsRecords` (`assetId`);--> statement-breakpoint
CREATE INDEX `sequences_episode_idx` ON `sequences` (`episodeId`);--> statement-breakpoint
CREATE INDEX `shots_episode_idx` ON `shots` (`episodeId`);