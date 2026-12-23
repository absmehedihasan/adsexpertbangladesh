-- ============================================================
-- DiaTrust — MySQL Database Schema + Seed Data
-- phpMyAdmin-এ import করুন: আগে cPanel থেকে MySQL Database ও User
-- তৈরি করে User-কে Database-এ All Privileges দিন, তারপর সেই
-- Database সিলেক্ট করে এই ফাইলটি Import করুন।
-- এই ফাইলে কোনো password/API key নেই।
-- ============================================================

SET NAMES utf8mb4;
SET time_zone = '+06:00';

CREATE TABLE IF NOT EXISTS `settings` (
  `id` INT NOT NULL PRIMARY KEY,
  `data` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `phone` VARCHAR(191) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `data` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_products_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `phone` VARCHAR(32) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `data` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_orders_phone` (`phone`),
  INDEX `idx_orders_status` (`status`),
  INDEX `idx_orders_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `incomplete_orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `phone` VARCHAR(32) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `data` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_incomplete_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `leads` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `phone` VARCHAR(32) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `data` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_leads_phone` (`phone`),
  INDEX `idx_leads_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `dashboard_users` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `phone` VARCHAR(191) NOT NULL DEFAULT '',
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `data` JSON NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_users_name` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blocklist` (
  `ip` VARCHAR(64) NOT NULL PRIMARY KEY,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Seed: DiaTrust প্রোডাক্ট (৳999, ফ্রি ডেলিভারি) ----------
INSERT IGNORE INTO `products` (`id`, `phone`, `status`, `data`) VALUES (
  'diatrust-1', '', 'active',
  '{"id":"diatrust-1","name":"DiaTrust ক্যাপসুল","price":999,"stock":100,"description":"প্রাকৃতিক উপাদানে তৈরি DiaTrust ক্যাপসুল। প্রতিদিন সকালে খালি পেটে একটি করে ট্যাবলেট সেবন করুন।","image":"https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-10-11-at-1.40.45-AM-9-1024x768.jpeg","gallery":["https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-10-11-at-1.40.45-AM-9-1024x768.jpeg","https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-11-04-at-9.23.12-PM-1024x1024.jpeg","https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-10-11-at-11.39.36-PM.jpeg","https://diatrust.healthzonesbd.shop/wp-content/uploads/2026/11/WhatsApp-Image-2026-09-29-at-11.53.09-PM-300x300-1.webp"],"active":true}'
);

-- ---------- Seed: ডিফল্ট সেটিংস (কোনো secret নেই; key ড্যাশবোর্ড থেকে বসবে) ----------
INSERT IGNORE INTO `settings` (`id`, `data`) VALUES (
  1,
  '{"brandName":"DiaTrust","phone":"01822418613","whatsapp":"01822418613","email":"","address":"","headline":"প্রাকৃতিকভাবে ডায়াবেটিস নিয়ন্ত্রণে রাখুন","subHeadline":"DiaTrust ক্যাপসুল রক্তে শর্করার মাত্রা ঠিক রাখতে সাহায্য করে। সারাদেশে ফ্রি ডেলিভারি, ক্যাশ অন ডেলিভারি — অগ্রিম টাকা লাগবে না।","benefits":["রক্তে শর্করার মাত্রা নিয়ন্ত্রণে সাহায্য করে","প্রাকৃতিক উপাদানে তৈরি","প্রতিদিন সকালে খালি পেটে মাত্র একটি ট্যাবলেট","সারাদেশে ফ্রি ডেলিভারি ও ক্যাশ অন ডেলিভারি"],"footerText":"DiaTrust — আপনার সুস্থ জীবনের সঙ্গী","logo":"","heroImage":"","deliveryCharge":0,"pixelId":"","pixelToken":"","pixelTestEventCode":"","tiktokPixelId":"","ga4Id":"","gtmId":"","events":{"pageView":true,"viewContent":true,"addToCart":true,"initiateCheckout":true,"purchase":true},"fraudProvider":"smartpos","fraudKeys":{"smartpos":"","fraudbd":"","frauddetect":""},"ecomEnabled":false,"ecomUrl":"","ecomApiKey":"","chatbotEnabled":true,"chatbotWelcome":"আসসালামু আলাইকুম! আমি DiaTrust-এর সহকারী। প্রোডাক্ট, দাম, ডেলিভারি বা অর্ডার সম্পর্কে যেকোনো প্রশ্ন করুন। চাইলে আপনার মোবাইল নাম্বারটি দিন, আমাদের টিম কল করে বিস্তারিত জানিয়ে দেবে।"}'
);
