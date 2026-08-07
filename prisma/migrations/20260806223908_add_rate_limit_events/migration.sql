-- CreateTable
CREATE TABLE `RateLimitEvent` (
    `id` VARCHAR(191) NOT NULL,
    `scope` ENUM('LOGIN', 'REGISTRATION', 'PASSWORD_RESET', 'EMAIL_VERIFICATION', 'WEBHOOK') NOT NULL,
    `identifier` VARCHAR(191) NOT NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RateLimitEvent_scope_createdAt_idx`(`scope`, `createdAt`),
    INDEX `RateLimitEvent_identifier_idx`(`identifier`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
