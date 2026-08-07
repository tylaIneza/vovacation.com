-- DropForeignKey
ALTER TABLE `AdminLog` DROP FOREIGN KEY `AdminLog_adminId_fkey`;

-- AlterTable
ALTER TABLE `AdminLog` ADD COLUMN `newValue` JSON NULL,
    ADD COLUMN `previousValue` JSON NULL,
    ADD COLUMN `requestId` VARCHAR(191) NULL,
    ADD COLUMN `result` ENUM('SUCCESS', 'FAILURE') NOT NULL DEFAULT 'SUCCESS',
    MODIFY `adminId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `AdminLog_requestId_idx` ON `AdminLog`(`requestId`);

-- AddForeignKey
ALTER TABLE `AdminLog` ADD CONSTRAINT `AdminLog_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
