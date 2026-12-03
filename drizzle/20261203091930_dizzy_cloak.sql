CREATE TABLE `companies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL,
	`gstin` text NOT NULL,
	`state_name` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`invoice_no` text NOT NULL,
	`invoice_title` text DEFAULT 'PROFORMA INVOICE',
	`invoice_date` text NOT NULL,
	`company_id` integer,
	`party_id` integer,
	`company_name` text NOT NULL,
	`company_address` text NOT NULL,
	`company_gstin` text NOT NULL,
	`company_state_name` text NOT NULL,
	`party_name` text NOT NULL,
	`party_address` text NOT NULL,
	`party_gstin` text NOT NULL,
	`party_state_name` text NOT NULL,
	`items_json` text NOT NULL,
	`subtotal` real NOT NULL,
	`gst_entries_json` text NOT NULL,
	`round_off` real DEFAULT 0,
	`total_amount` real NOT NULL,
	`transport` text,
	`declaration` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`is_canceled` integer DEFAULT false NOT NULL,
	`cancel_reason` text DEFAULT '',
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_invoice_no_unique` ON `invoices` (`invoice_no`);--> statement-breakpoint
CREATE TABLE `parties` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL,
	`gstin` text NOT NULL,
	`state_name` text NOT NULL,
	`amount` real DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `transaction_ledgers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`party_id` integer NOT NULL,
	`party_name` text NOT NULL,
	`party_gstin` text DEFAULT '' NOT NULL,
	`invoice_id` integer,
	`invoice_no` text,
	`entry_date` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`debit` real DEFAULT 0 NOT NULL,
	`credit` real DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
