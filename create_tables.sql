-- IPO Database Schema
-- Create database (optional - uncomment if needed)
-- CREATE DATABASE IF NOT EXISTS `ipo_db`;
-- USE `ipo_db`;

-- ============================================
-- Table: ipos
-- Main table for storing IPO records
-- ============================================
CREATE TABLE IF NOT EXISTS `ipos` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(500),
    `open` VARCHAR(50),
    `close` VARCHAR(50),
    `start_time` TIME,
    `end_time` TIME,
    `script_code` VARCHAR(50),
    `icon_url` TEXT,
    `min_price` DECIMAL(10, 2),
    `max_price` DECIMAL(10, 2),
    `lot_size` INT,
    `premium` TEXT,
    `allotment_date` VARCHAR(50),
    `listing_date` VARCHAR(50),
    `allotment_link` TEXT,
    `is_buyer` BOOLEAN DEFAULT FALSE,
    `is_seller` BOOLEAN DEFAULT FALSE,
    `is_pre_apply` BOOLEAN DEFAULT FALSE,
    `issue_size` VARCHAR(50),
    `current_status` VARCHAR(50),
    `ipo_type` VARCHAR(50) NULL,
    `listing_price` DECIMAL(10, 2) NULL,
    `slug` VARCHAR(255) DEFAULT '',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_script_code` (`script_code`),
    INDEX `idx_current_status` (`current_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: lead_managers
-- Table for storing lead manager information
-- ============================================
CREATE TABLE IF NOT EXISTS `lead_managers` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(500),
    `about_section` TEXT,
    `logo` TEXT,
    `address` TEXT,
    `email` VARCHAR(255),
    `phone` VARCHAR(50),
    `website` VARCHAR(500),
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Table: ipo_lead_manager
-- Pivot table for many-to-many relationship
-- between IPOs and Lead Managers
-- ============================================
CREATE TABLE IF NOT EXISTS `ipo_lead_manager` (
    `ipo_id` INT,
    `lead_manager_id` INT,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`ipo_id`, `lead_manager_id`),
    FOREIGN KEY (`ipo_id`) REFERENCES `ipos`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`lead_manager_id`) REFERENCES `lead_managers`(`id`) ON DELETE CASCADE,
    INDEX `idx_ipo_id` (`ipo_id`),
    INDEX `idx_lead_manager_id` (`lead_manager_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
