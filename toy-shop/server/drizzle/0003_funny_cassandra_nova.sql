CREATE TABLE `addresses` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`recipient` varchar(255) NOT NULL,
	`phone` varchar(40) NOT NULL,
	`city` varchar(255) NOT NULL,
	`street` varchar(255) NOT NULL,
	`building` varchar(100) NOT NULL,
	`apartment` varchar(100),
	`postal_code` varchar(5) NOT NULL,
	`is_default` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `addresses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cart_items` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`product_id` varchar(128) NOT NULL,
	`quantity` int unsigned NOT NULL,
	CONSTRAINT `cart_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `cart_items_user_product_uq` UNIQUE(`user_id`,`product_id`),
	CONSTRAINT `cart_items_quantity_positive` CHECK(`cart_items`.`quantity` > 0)
);
--> statement-breakpoint
CREATE TABLE `cart_merge_receipts` (
	`merge_id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cart_merge_receipts_merge_id` PRIMARY KEY(`merge_id`)
);
--> statement-breakpoint
ALTER TABLE `orders` ADD `delivery_recipient` varchar(255);--> statement-breakpoint
ALTER TABLE `orders` ADD `delivery_phone` varchar(40);--> statement-breakpoint
ALTER TABLE `addresses` ADD CONSTRAINT `addresses_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `cart_merge_receipts` ADD CONSTRAINT `cart_merge_receipts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `addresses_user_id_idx` ON `addresses` (`user_id`);--> statement-breakpoint
CREATE INDEX `cart_merge_receipts_user_id_idx` ON `cart_merge_receipts` (`user_id`);