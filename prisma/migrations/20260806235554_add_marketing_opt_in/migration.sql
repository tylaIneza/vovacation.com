-- AlterTable
ALTER TABLE `User` ADD COLUMN `marketingOptIn` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `marketingOptInAt` DATETIME(3) NULL;
