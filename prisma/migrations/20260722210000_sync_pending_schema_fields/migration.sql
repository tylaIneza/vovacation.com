-- Catches up two schema-only additions that were never migrated: the
-- partner-verification fields on User, and the PlatformSettings table.
-- Neither is read by any application code yet (both are "schema-ready,
-- feature not built" per the surrounding schema comments), so this is purely
-- additive and has no effect on current behavior.

-- AlterTable
ALTER TABLE `User` ADD COLUMN `verificationNote` TEXT NULL,
    ADD COLUMN `verificationStatus` ENUM('PENDING', 'APPROVED', 'REJECTED') NULL DEFAULT 'PENDING',
    ADD COLUMN `verifiedAt` DATETIME(3) NULL,
    ADD COLUMN `verifiedById` VARCHAR(191) NULL;

-- Pre-existing HOTEL_OWNER accounts are already trusted, active partners —
-- per the schema comment on OwnerVerificationStatus, they must not be
-- retroactively gated by this new column; only new registrations start
-- PENDING.
UPDATE `User` SET `verificationStatus` = 'APPROVED', `verifiedAt` = NOW(3)
  WHERE `role` = 'HOTEL_OWNER';

-- CreateIndex
CREATE INDEX `User_verificationStatus_idx` ON `User`(`verificationStatus`);

-- CreateTable
CREATE TABLE `PlatformSettings` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'singleton',
    `commissionRate` DECIMAL(5, 2) NOT NULL DEFAULT 10.00,
    `updatedAt` DATETIME(3) NOT NULL,
    `updatedById` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
