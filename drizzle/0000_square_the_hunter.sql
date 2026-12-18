CREATE TABLE `records` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`rev` text NOT NULL,
	`content` text,
	PRIMARY KEY(`owner`, `id`)
);
