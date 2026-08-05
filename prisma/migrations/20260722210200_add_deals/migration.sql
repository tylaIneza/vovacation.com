-- AlterTable
ALTER TABLE `AdminPermission` MODIFY `permission` ENUM('MANAGE_USERS', 'MANAGE_ADMINS', 'MANAGE_PROPERTIES', 'APPROVE_PROPERTIES', 'MANAGE_BOOKINGS', 'MANAGE_PAYMENTS', 'MANAGE_REFUNDS', 'MANAGE_COMMISSIONS', 'MANAGE_PAYOUTS', 'MANAGE_REVIEWS', 'MANAGE_DESTINATIONS', 'MANAGE_CONTENT', 'MANAGE_PROMOTIONS', 'MANAGE_DEALS', 'MANAGE_SEO', 'MANAGE_SUPPORT', 'VIEW_ANALYTICS', 'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS') NOT NULL;

-- CreateTable
CREATE TABLE `Deal` (
    `id` VARCHAR(191) NOT NULL,
    `propertyId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `image` VARCHAR(191) NULL,
    `category` ENUM('WEEKEND', 'LUXURY', 'LAST_MINUTE', 'SEASONAL') NOT NULL,
    `discountPct` INTEGER NULL,
    `startDate` DATE NULL,
    `endDate` DATE NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Deal_slug_key`(`slug`),
    INDEX `Deal_propertyId_idx`(`propertyId`),
    INDEX `Deal_category_idx`(`category`),
    INDEX `Deal_featured_idx`(`featured`),
    INDEX `Deal_active_idx`(`active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Deal` ADD CONSTRAINT `Deal_propertyId_fkey` FOREIGN KEY (`propertyId`) REFERENCES `Property`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
