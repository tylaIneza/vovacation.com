-- DropForeignKey
ALTER TABLE `Refund` DROP FOREIGN KEY `Refund_paymentId_fkey`;

-- AlterTable
ALTER TABLE `Refund` ADD COLUMN `experiencePaymentId` VARCHAR(191) NULL,
    MODIFY `paymentId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `Refund_experiencePaymentId_idx` ON `Refund`(`experiencePaymentId`);

-- AddForeignKey
ALTER TABLE `Refund` ADD CONSTRAINT `Refund_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `Payment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Refund` ADD CONSTRAINT `Refund_experiencePaymentId_fkey` FOREIGN KEY (`experiencePaymentId`) REFERENCES `ExperiencePayment`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
