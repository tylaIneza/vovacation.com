-- AlterTable
ALTER TABLE `Coupon` ADD COLUMN `maxDiscount` DECIMAL(10, 2) NULL,
    ADD COLUMN `minSpend` DECIMAL(10, 2) NULL;
