-- Replaces Review.approved (Boolean) with Review.status (ReviewStatus),
-- which schema.prisma already declared but no migration ever applied.
-- Backfills status from the old column before dropping it so no moderation
-- state is lost.

-- AlterTable
ALTER TABLE `Review` ADD COLUMN `status` ENUM('PENDING', 'APPROVED', 'HIDDEN') NOT NULL DEFAULT 'PENDING';

-- Backfill from the old boolean column before dropping it.
UPDATE `Review` SET `status` = 'APPROVED' WHERE `approved` = true;

-- DropIndex
DROP INDEX `Review_approved_idx` ON `Review`;

-- AlterTable
ALTER TABLE `Review` DROP COLUMN `approved`;

-- CreateIndex
CREATE INDEX `Review_status_idx` ON `Review`(`status`);
