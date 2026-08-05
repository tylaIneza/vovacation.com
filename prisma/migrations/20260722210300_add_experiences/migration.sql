-- AlterTable
ALTER TABLE `AdminPermission` MODIFY `permission` ENUM('MANAGE_USERS', 'MANAGE_ADMINS', 'MANAGE_PROPERTIES', 'APPROVE_PROPERTIES', 'MANAGE_BOOKINGS', 'MANAGE_PAYMENTS', 'MANAGE_REFUNDS', 'MANAGE_COMMISSIONS', 'MANAGE_PAYOUTS', 'MANAGE_REVIEWS', 'MANAGE_DESTINATIONS', 'MANAGE_CONTENT', 'MANAGE_PROMOTIONS', 'MANAGE_DEALS', 'MANAGE_EXPERIENCES', 'MANAGE_SEO', 'MANAGE_SUPPORT', 'VIEW_ANALYTICS', 'MANAGE_SETTINGS', 'VIEW_AUDIT_LOGS') NOT NULL;

-- CreateTable
CREATE TABLE `Experience` (
    `id` VARCHAR(191) NOT NULL,
    `cityId` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `category` ENUM('CITY_TOUR', 'COOKING_CLASS', 'ADVENTURE', 'CULTURAL', 'WILDLIFE', 'WELLNESS') NOT NULL,
    `pricePerPerson` DECIMAL(10, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `durationMinutes` INTEGER NULL,
    `maxParticipants` INTEGER NOT NULL DEFAULT 10,
    `image` VARCHAR(191) NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    UNIQUE INDEX `Experience_slug_key`(`slug`),
    INDEX `Experience_cityId_idx`(`cityId`),
    INDEX `Experience_category_idx`(`category`),
    INDEX `Experience_featured_idx`(`featured`),
    INDEX `Experience_active_idx`(`active`),
    INDEX `Experience_deletedAt_idx`(`deletedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExperienceImage` (
    `id` VARCHAR(191) NOT NULL,
    `experienceId` VARCHAR(191) NOT NULL,
    `url` VARCHAR(191) NOT NULL,
    `altText` VARCHAR(191) NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `isCover` BOOLEAN NOT NULL DEFAULT false,

    INDEX `ExperienceImage_experienceId_idx`(`experienceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExperienceAvailability` (
    `id` VARCHAR(191) NOT NULL,
    `experienceId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `timeSlot` VARCHAR(191) NOT NULL,
    `maxParticipants` INTEGER NOT NULL,
    `isBlocked` BOOLEAN NOT NULL DEFAULT false,

    INDEX `ExperienceAvailability_experienceId_idx`(`experienceId`),
    INDEX `ExperienceAvailability_date_idx`(`date`),
    UNIQUE INDEX `ExperienceAvailability_experienceId_date_timeSlot_key`(`experienceId`, `date`, `timeSlot`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExperienceBooking` (
    `id` VARCHAR(191) NOT NULL,
    `bookingNumber` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `experienceId` VARCHAR(191) NOT NULL,
    `availabilityId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `timeSlot` VARCHAR(191) NOT NULL,
    `participants` INTEGER NOT NULL DEFAULT 1,
    `totalAmount` DECIMAL(10, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `status` ENUM('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ExperienceBooking_bookingNumber_key`(`bookingNumber`),
    INDEX `ExperienceBooking_userId_idx`(`userId`),
    INDEX `ExperienceBooking_experienceId_idx`(`experienceId`),
    INDEX `ExperienceBooking_availabilityId_idx`(`availabilityId`),
    INDEX `ExperienceBooking_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ExperiencePayment` (
    `id` VARCHAR(191) NOT NULL,
    `experienceBookingId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
    `provider` VARCHAR(191) NULL,
    `transactionId` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
    `paidAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ExperiencePayment_experienceBookingId_key`(`experienceBookingId`),
    UNIQUE INDEX `ExperiencePayment_transactionId_key`(`transactionId`),
    INDEX `ExperiencePayment_userId_idx`(`userId`),
    INDEX `ExperiencePayment_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Experience` ADD CONSTRAINT `Experience_cityId_fkey` FOREIGN KEY (`cityId`) REFERENCES `City`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperienceImage` ADD CONSTRAINT `ExperienceImage_experienceId_fkey` FOREIGN KEY (`experienceId`) REFERENCES `Experience`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperienceAvailability` ADD CONSTRAINT `ExperienceAvailability_experienceId_fkey` FOREIGN KEY (`experienceId`) REFERENCES `Experience`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperienceBooking` ADD CONSTRAINT `ExperienceBooking_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperienceBooking` ADD CONSTRAINT `ExperienceBooking_experienceId_fkey` FOREIGN KEY (`experienceId`) REFERENCES `Experience`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperienceBooking` ADD CONSTRAINT `ExperienceBooking_availabilityId_fkey` FOREIGN KEY (`availabilityId`) REFERENCES `ExperienceAvailability`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperiencePayment` ADD CONSTRAINT `ExperiencePayment_experienceBookingId_fkey` FOREIGN KEY (`experienceBookingId`) REFERENCES `ExperienceBooking`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ExperiencePayment` ADD CONSTRAINT `ExperiencePayment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
