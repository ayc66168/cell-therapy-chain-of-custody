CREATE TABLE `attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`filePath` varchar(512) NOT NULL,
	`fileType` enum('pdf','jpg','png','xls','csv','docx','other') NOT NULL,
	`fileSize` int,
	`mimeType` varchar(100),
	`uploadedById` int NOT NULL,
	`uploadedAt` timestamp NOT NULL DEFAULT (now()),
	`description` text,
	`version` int DEFAULT 1,
	CONSTRAINT `attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `auditRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entityType` varchar(50) NOT NULL,
	`entityId` int NOT NULL,
	`action` enum('create','update','delete') NOT NULL,
	`fieldName` varchar(100),
	`oldValue` text,
	`newValue` text,
	`changedById` int NOT NULL,
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	`reasonCode` varchar(50),
	`reasonText` text,
	`systemSource` varchar(50) DEFAULT 'manual',
	`ipAddress` varchar(45),
	`userAgent` text,
	CONSTRAINT `auditRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `chainOfIdentities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`coiNumber` varchar(255) NOT NULL,
	`patientDonorCodedId` varchar(255) NOT NULL,
	`verificationStatus` boolean DEFAULT false,
	`verificationMethod` enum('barcode_scan','rfid','manual_dual_verification','documentation_review','other'),
	`verifierId` int,
	`verificationTimestamp` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `chainOfIdentities_id` PRIMARY KEY(`id`),
	CONSTRAINT `chainOfIdentities_coiNumber_unique` UNIQUE(`coiNumber`)
);
--> statement-breakpoint
CREATE TABLE `cocEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`materialId` int NOT NULL,
	`eventType` enum('collection_occurred','chain_of_identity_verified','product_shipped','product_received','product_inspected_accepted','product_quarantined_released','product_administered','external_event','evidence_only_event','custody_gap','unknown_custody_period') NOT NULL,
	`eventStatus` enum('completed','failed','exception','pending') NOT NULL DEFAULT 'completed',
	`eventTimestamp` timestamp NOT NULL,
	`locationId` int,
	`performedById` int,
	`description` text,
	`systemSource` enum('manual','automated','api') NOT NULL DEFAULT 'manual',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cocEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `coiVerificationEvidence` (
	`id` int AUTO_INCREMENT NOT NULL,
	`coiId` int NOT NULL,
	`eventId` int,
	`verificationMethod` enum('barcode_scan','rfid','manual_dual_verification','documentation_review','other') NOT NULL,
	`verificationStatus` boolean NOT NULL,
	`verifierId` int NOT NULL,
	`verificationTimestamp` timestamp NOT NULL,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `coiVerificationEvidence_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `conditionLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`temperature` decimal(8,2),
	`temperatureUnit` enum('C','F','K'),
	`humidity` decimal(5,2),
	`packagingIntegrity` enum('intact','damaged','unknown'),
	`cryoshipper_id` varchar(255),
	`shockIndicator` boolean,
	`recordedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conditionLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `custodyTransfers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`fromOrganizationId` int,
	`fromOrganizationName` varchar(255),
	`fromPersonId` int,
	`fromPersonName` varchar(255),
	`toOrganizationId` int,
	`toOrganizationName` varchar(255),
	`toPersonId` int,
	`toPersonName` varchar(255),
	`digitalSignatureFrom` text,
	`digitalSignatureTo` text,
	`transferTimestamp` timestamp,
	`transferType` enum('handoff','receipt','pickup','delivery'),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `custodyTransfers_id` PRIMARY KEY(`id`),
	CONSTRAINT `custodyTransfers_eventId_unique` UNIQUE(`eventId`)
);
--> statement-breakpoint
CREATE TABLE `exceptionRecords` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`exceptionCode` varchar(50) NOT NULL,
	`description` text NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL,
	`correctiveAction` text,
	`resolved` boolean DEFAULT false,
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `exceptionRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `facilities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`address` text,
	`city` varchar(100),
	`state` varchar(100),
	`postalCode` varchar(20),
	`country` varchar(100),
	`gpsLatitude` decimal(10,8),
	`gpsLongitude` decimal(11,8),
	`facilityType` enum('apheresis_center','manufacturing_site','treatment_center','storage','transport') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `facilities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`facilityId` int NOT NULL,
	`parentLocationId` int,
	`name` varchar(255) NOT NULL,
	`type` enum('department','room','storage','transport','other'),
	`gpsLatitude` decimal(10,8),
	`gpsLongitude` decimal(11,8),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `locations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `materials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`coiId` int NOT NULL,
	`bagId` varchar(255),
	`cassetteId` varchar(255),
	`shipperId` varchar(255),
	`vialId` varchar(255),
	`batchLotId` varchar(255),
	`containerId` varchar(255),
	`labelId` varchar(255),
	`materialType` enum('apheresis','intermediate','final_product','other') NOT NULL,
	`status` enum('collected','in_transit','received','processing','stored','shipped','delivered','administered','discarded') NOT NULL DEFAULT 'collected',
	`quantity` varchar(100),
	`unit` varchar(50),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `materials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`type` enum('collection_site','manufacturing','treatment_center','courier','other') NOT NULL,
	`regulatoryId` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `permissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`permissionName` varchar(100) NOT NULL,
	`resource` varchar(50) NOT NULL,
	`action` varchar(50) NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `permissions_id` PRIMARY KEY(`id`),
	CONSTRAINT `permissions_permissionName_unique` UNIQUE(`permissionName`)
);
--> statement-breakpoint
CREATE TABLE `qualityChecks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`gmpChecksPassed` boolean,
	`inspector` varchar(255),
	`qcTimestamp` timestamp,
	`qcType` enum('receipt_inspection','in_process','release_testing','bedside_verification'),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `qualityChecks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rolePermissionAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roleId` int NOT NULL,
	`permissionId` int NOT NULL,
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rolePermissionAssignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `rolePermission_idx` UNIQUE(`roleId`,`permissionId`)
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roleName` varchar(100) NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `roles_id` PRIMARY KEY(`id`),
	CONSTRAINT `roles_roleName_unique` UNIQUE(`roleName`)
);
--> statement-breakpoint
CREATE TABLE `transportLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`courierId` int,
	`courierName` varchar(255),
	`trackingNumber` varchar(255),
	`routeCheckpoint` varchar(255),
	`checkpointTimestamp` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `transportLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userRoleAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`roleId` int NOT NULL,
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	`assignedById` int,
	CONSTRAINT `userRoleAssignments_id` PRIMARY KEY(`id`),
	CONSTRAINT `userRole_idx` UNIQUE(`userId`,`roleId`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `organizationId` int;--> statement-breakpoint
ALTER TABLE `users` ADD `active` boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX `eventId_idx` ON `attachments` (`eventId`);--> statement-breakpoint
CREATE INDEX `entity_idx` ON `auditRecords` (`entityType`,`entityId`);--> statement-breakpoint
CREATE INDEX `changedAt_idx` ON `auditRecords` (`changedAt`);--> statement-breakpoint
CREATE INDEX `changedBy_idx` ON `auditRecords` (`changedById`);--> statement-breakpoint
CREATE INDEX `coiNumber_idx` ON `chainOfIdentities` (`coiNumber`);--> statement-breakpoint
CREATE INDEX `patientDonorCodedId_idx` ON `chainOfIdentities` (`patientDonorCodedId`);--> statement-breakpoint
CREATE INDEX `materialId_idx` ON `cocEvents` (`materialId`);--> statement-breakpoint
CREATE INDEX `eventType_idx` ON `cocEvents` (`eventType`);--> statement-breakpoint
CREATE INDEX `eventTimestamp_idx` ON `cocEvents` (`eventTimestamp`);--> statement-breakpoint
CREATE INDEX `eventStatus_idx` ON `cocEvents` (`eventStatus`);--> statement-breakpoint
CREATE INDEX `coiId_idx` ON `coiVerificationEvidence` (`coiId`);--> statement-breakpoint
CREATE INDEX `eventId_idx` ON `coiVerificationEvidence` (`eventId`);--> statement-breakpoint
CREATE INDEX `eventId_idx` ON `conditionLogs` (`eventId`);--> statement-breakpoint
CREATE INDEX `eventId_idx` ON `exceptionRecords` (`eventId`);--> statement-breakpoint
CREATE INDEX `exceptionCode_idx` ON `exceptionRecords` (`exceptionCode`);--> statement-breakpoint
CREATE INDEX `bagId_idx` ON `materials` (`bagId`);--> statement-breakpoint
CREATE INDEX `coiId_idx` ON `materials` (`coiId`);--> statement-breakpoint
CREATE INDEX `status_idx` ON `materials` (`status`);--> statement-breakpoint
CREATE INDEX `eventId_idx` ON `qualityChecks` (`eventId`);--> statement-breakpoint
CREATE INDEX `eventId_idx` ON `transportLogs` (`eventId`);--> statement-breakpoint
CREATE INDEX `trackingNumber_idx` ON `transportLogs` (`trackingNumber`);