-- AlterTable
ALTER TABLE `Property` ADD COLUMN `cancellationPolicy` TEXT NULL,
    ADD COLUMN `checkInTime` VARCHAR(191) NULL,
    ADD COLUMN `checkOutTime` VARCHAR(191) NULL,
    ADD COLUMN `paymentPolicy` TEXT NULL;
