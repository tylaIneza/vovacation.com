-- AlterTable
ALTER TABLE `AdminLog` ADD COLUMN `entityId` VARCHAR(191) NULL,
    ADD COLUMN `entityType` VARCHAR(191) NULL,
    ADD COLUMN `ipAddress` VARCHAR(191) NULL,
    ADD COLUMN `userAgent` TEXT NULL;

-- AlterTable
ALTER TABLE `User` ADD COLUMN `twoFactorEnabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `twoFactorSecret` VARCHAR(191) NULL,
    MODIFY `role` ENUM('SUPER_ADMIN', 'ADMIN', 'HOTEL_OWNER', 'CUSTOMER') NOT NULL DEFAULT 'CUSTOMER';

-- CreateTable
CREATE TABLE `AdminPermission` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `permission` ENUM('MANAGE_USERS', 'MANAGE_ADMINS', 'MANAGE_PROPERTIES', 'APPROVE_PROPERTIES', 'MANAGE_BOOKINGS', 'MANAGE_PAYMENTS', 'MANAGE_REFUNDS', 'MANAGE_COMMISSIONS', 'MANAGE_PAYOUTS', 'MANAGE_REVIEWS', 'MANAGE_DESTINATIONS', 'MANAGE_CONTENT', 'MANAGE_PROMOTIONS', 'MANAGE_SEO', 'MANAGE_SUPPORT', 'VIEW_ANALYTICS', 'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS') NOT NULL,
    `grantedById` VARCHAR(191) NOT NULL,
    `grantedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdminPermission_userId_idx`(`userId`),
    UNIQUE INDEX `AdminPermission_userId_permission_key`(`userId`, `permission`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `AdminLog_entityType_entityId_idx` ON `AdminLog`(`entityType`, `entityId`);

-- AddForeignKey
ALTER TABLE `AdminPermission` ADD CONSTRAINT `AdminPermission_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AdminPermission` ADD CONSTRAINT `AdminPermission_grantedById_fkey` FOREIGN KEY (`grantedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
