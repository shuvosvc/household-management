-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Aug 25, 2025 at 10:40 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `household_manager`
--

-- --------------------------------------------------------

--
-- Table structure for table `accounts`
--

CREATE TABLE `accounts` (
  `id` varchar(255) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `type` varchar(255) NOT NULL,
  `provider` varchar(255) NOT NULL,
  `providerAccountId` varchar(255) NOT NULL,
  `refresh_token` text DEFAULT NULL,
  `access_token` text DEFAULT NULL,
  `expires_at` int(11) DEFAULT NULL,
  `token_type` varchar(255) DEFAULT NULL,
  `scope` varchar(255) DEFAULT NULL,
  `id_token` text DEFAULT NULL,
  `session_state` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `contributions`
--

CREATE TABLE `contributions` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `household_id` varchar(36) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `description` text DEFAULT NULL,
  `contribution_date` date NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `contributions`
--

INSERT INTO `contributions` (`id`, `household_id`, `user_id`, `amount`, `description`, `contribution_date`, `created_at`) VALUES
('2c20e549-5469-11f0-ac1d-047c163ac30e', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', '7c03ad00-2d48-430a-9804-92341ce43c7a', 1000.00, NULL, '2025-06-29', '2025-06-28 21:45:13'),
('6a289af0-54d0-11f0-a8a3-047c163ac30e', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '7c03ad00-2d48-430a-9804-92341ce43c7a', 1000.00, 'dis', '2025-06-29', '2025-06-29 10:04:15');

-- --------------------------------------------------------

--
-- Table structure for table `expenses`
--

CREATE TABLE `expenses` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `household_id` varchar(36) NOT NULL,
  `paid_by` varchar(255) NOT NULL,
  `category_id` varchar(36) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `expense_date` date NOT NULL,
  `receipt_url` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `expenses`
--

INSERT INTO `expenses` (`id`, `household_id`, `paid_by`, `category_id`, `title`, `description`, `amount`, `expense_date`, `receipt_url`, `created_at`, `updated_at`) VALUES
('2c771a0d-461e-4f0f-8983-5937b2fd49f8', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', '7c03ad00-2d48-430a-9804-92341ce43c7a', '3a019980-544d-11f0-a510-047c163ac30e', 'huge bazar', '', 3000.00, '2025-06-29', NULL, '2025-06-28 22:30:43', '2025-06-28 22:30:43'),
('779d8196-f9d1-41c6-9111-221d0faf1837', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '34f0d452-e20f-4419-ac36-0d83a5c09258', '3a019980-544d-11f0-a510-047c163ac30e', 'bazar', 'bazar', 200.00, '2025-06-29', NULL, '2025-06-29 10:03:16', '2025-06-29 10:03:16'),
('f68c6077-9cba-4d65-afe6-03686c7bf5c1', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', '12ba575f-9eda-49c7-94d4-8ff2e5ed60ce', '3a019980-544d-11f0-a510-047c163ac30e', 'bazar', '', 100.00, '2025-06-29', NULL, '2025-06-28 21:17:05', '2025-06-28 21:17:05');

-- --------------------------------------------------------

--
-- Table structure for table `expense_categories`
--

CREATE TABLE `expense_categories` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `name` varchar(100) NOT NULL,
  `color` varchar(7) DEFAULT '#6366f1',
  `icon` varchar(50) DEFAULT 'receipt'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `expense_categories`
--

INSERT INTO `expense_categories` (`id`, `name`, `color`, `icon`) VALUES
('3a019980-544d-11f0-a510-047c163ac30e', 'Groceries', '#10b981', 'shopping-cart'),
('3a01b365-544d-11f0-a510-047c163ac30e', 'Rent', '#f59e0b', 'home'),
('3a01b3c9-544d-11f0-a510-047c163ac30e', 'Utilities', '#3b82f6', 'zap'),
('3a01b3dc-544d-11f0-a510-047c163ac30e', 'Internet', '#8b5cf6', 'wifi'),
('3a01b3ee-544d-11f0-a510-047c163ac30e', 'Transportation', '#ef4444', 'car'),
('3a01b3fc-544d-11f0-a510-047c163ac30e', 'Entertainment', '#ec4899', 'film'),
('3a01b410-544d-11f0-a510-047c163ac30e', 'Healthcare', '#06b6d4', 'heart'),
('3a01b41f-544d-11f0-a510-047c163ac30e', 'Other', '#6b7280', 'more-horizontal');

-- --------------------------------------------------------

--
-- Table structure for table `expense_splits`
--

CREATE TABLE `expense_splits` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `expense_id` varchar(36) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `paid` tinyint(1) DEFAULT 0,
  `paid_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `expense_splits`
--

INSERT INTO `expense_splits` (`id`, `expense_id`, `user_id`, `amount`, `paid`, `paid_at`) VALUES
('3e041780-5465-11f0-ac1d-047c163ac30e', 'f68c6077-9cba-4d65-afe6-03686c7bf5c1', '7c03ad00-2d48-430a-9804-92341ce43c7a', 50.00, 0, NULL),
('3e04a250-5465-11f0-ac1d-047c163ac30e', 'f68c6077-9cba-4d65-afe6-03686c7bf5c1', '12ba575f-9eda-49c7-94d4-8ff2e5ed60ce', 50.00, 0, NULL),
('46ab2ac7-54d0-11f0-a8a3-047c163ac30e', '779d8196-f9d1-41c6-9111-221d0faf1837', '34f0d452-e20f-4419-ac36-0d83a5c09258', 100.00, 0, NULL),
('46aba4c9-54d0-11f0-a8a3-047c163ac30e', '779d8196-f9d1-41c6-9111-221d0faf1837', '7c03ad00-2d48-430a-9804-92341ce43c7a', 100.00, 1, '2025-06-29 10:04:15'),
('876d036c-546f-11f0-ac1d-047c163ac30e', '2c771a0d-461e-4f0f-8983-5937b2fd49f8', '7c03ad00-2d48-430a-9804-92341ce43c7a', 1500.00, 1, '2025-06-28 22:55:31'),
('876d62c9-546f-11f0-ac1d-047c163ac30e', '2c771a0d-461e-4f0f-8983-5937b2fd49f8', '12ba575f-9eda-49c7-94d4-8ff2e5ed60ce', 1500.00, 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `households`
--

CREATE TABLE `households` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `name` varchar(255) NOT NULL,
  `created_by` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `households`
--

INSERT INTO `households` (`id`, `name`, `created_by`, `created_at`, `updated_at`) VALUES
('0b9d12ea-cade-47cb-ac35-926e525df101', 'jamgora', '22eaf314-3983-499f-b522-1f3226f703a9', '2025-07-25 21:51:05', '2025-07-25 21:51:05'),
('61fcca32-c1f6-4c17-88fd-bc25d5a9384e', 'home sweet home', '34f0d452-e20f-4419-ac36-0d83a5c09258', '2025-06-29 09:59:46', '2025-06-29 09:59:46'),
('b42a705d-e0e0-4ecf-8c44-efa05aca9e1c', 'shewrapara', 'd637358a-cbca-4c19-b929-a997f0aa2e74', '2025-07-25 21:50:28', '2025-07-25 21:50:28'),
('f9697b43-8ce7-4315-a0e2-60898fe70c19', 'home', '7c03ad00-2d48-430a-9804-92341ce43c7a', '2025-06-28 20:40:42', '2025-06-28 20:40:42');

-- --------------------------------------------------------

--
-- Table structure for table `household_members`
--

CREATE TABLE `household_members` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `household_id` varchar(36) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `role` enum('admin','member') DEFAULT 'member',
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `household_members`
--

INSERT INTO `household_members` (`id`, `household_id`, `user_id`, `role`, `joined_at`) VALUES
('28ed859d-5460-11f0-ac1d-047c163ac30e', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', '7c03ad00-2d48-430a-9804-92341ce43c7a', 'admin', '2025-06-28 20:40:42'),
('2fc2acfe-5462-11f0-ac1d-047c163ac30e', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', '12ba575f-9eda-49c7-94d4-8ff2e5ed60ce', 'member', '2025-06-28 20:55:13'),
('60efdda6-69a1-11f0-a770-047c163ac30e', 'b42a705d-e0e0-4ecf-8c44-efa05aca9e1c', 'd637358a-cbca-4c19-b929-a997f0aa2e74', 'admin', '2025-07-25 21:50:28'),
('76dae771-69a1-11f0-a770-047c163ac30e', '0b9d12ea-cade-47cb-ac35-926e525df101', '22eaf314-3983-499f-b522-1f3226f703a9', 'admin', '2025-07-25 21:51:05'),
('966c4041-69a1-11f0-a770-047c163ac30e', '0b9d12ea-cade-47cb-ac35-926e525df101', 'd637358a-cbca-4c19-b929-a997f0aa2e74', 'member', '2025-07-25 21:51:58'),
('c99fac99-54cf-11f0-a8a3-047c163ac30e', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '34f0d452-e20f-4419-ac36-0d83a5c09258', 'admin', '2025-06-29 09:59:46'),
('e418be45-54cf-11f0-a8a3-047c163ac30e', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '7c03ad00-2d48-430a-9804-92341ce43c7a', 'member', '2025-06-29 10:00:31');

-- --------------------------------------------------------

--
-- Table structure for table `invitations`
--

CREATE TABLE `invitations` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `household_id` varchar(36) NOT NULL,
  `email` varchar(255) NOT NULL,
  `invited_by` varchar(255) NOT NULL,
  `status` enum('pending','accepted','declined') DEFAULT 'pending',
  `expires_at` timestamp NOT NULL DEFAULT (current_timestamp() + interval 7 day),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `invitations`
--

INSERT INTO `invitations` (`id`, `household_id`, `email`, `invited_by`, `status`, `expires_at`, `created_at`) VALUES
('69b83a12-4417-4fa1-b493-bae9ade3fb39', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', 'jani@gmail.com', '7c03ad00-2d48-430a-9804-92341ce43c7a', 'accepted', '2025-07-05 20:41:02', '2025-06-28 20:41:02'),
('84e66606-c989-47bf-97d1-c367fde8d75f', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '5arafatshovo@gmail.com', '34f0d452-e20f-4419-ac36-0d83a5c09258', 'accepted', '2025-07-06 09:59:58', '2025-06-29 09:59:58'),
('9b1502ee-c8d4-4fc0-9bba-ecaaf86f2e2e', '0b9d12ea-cade-47cb-ac35-926e525df101', 'test@gmail.com', '22eaf314-3983-499f-b522-1f3226f703a9', 'accepted', '2025-08-01 21:51:28', '2025-07-25 21:51:28');

-- --------------------------------------------------------

--
-- Table structure for table `meals`
--

CREATE TABLE `meals` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `household_id` varchar(36) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `meal_type` enum('breakfast','lunch','dinner') NOT NULL,
  `meal_date` date NOT NULL,
  `description` text DEFAULT NULL,
  `calories` int(11) DEFAULT 0,
  `cost` decimal(10,2) DEFAULT 0.00,
  `cost_per_person` decimal(10,2) DEFAULT 0.00,
  `participants_count` int(11) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `meals`
--

INSERT INTO `meals` (`id`, `household_id`, `user_id`, `meal_type`, `meal_date`, `description`, `calories`, `cost`, `cost_per_person`, `participants_count`, `created_at`, `updated_at`) VALUES
('047ee05e-54d0-11f0-a8a3-047c163ac30e', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '34f0d452-e20f-4419-ac36-0d83a5c09258', 'dinner', '2025-06-29', 'gygig', 51511, 212.00, 0.00, 1, '2025-06-29 10:01:25', '2025-06-29 10:01:25'),
('4cf92c36-54d1-11f0-a8a3-047c163ac30e', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '34f0d452-e20f-4419-ac36-0d83a5c09258', 'breakfast', '2025-06-29', 'mas', 101, 45.00, 0.00, 1, '2025-06-29 10:10:36', '2025-06-29 10:10:36'),
('73488a8e-54d1-11f0-a8a3-047c163ac30e', '61fcca32-c1f6-4c17-88fd-bc25d5a9384e', '34f0d452-e20f-4419-ac36-0d83a5c09258', 'dinner', '2025-06-30', 'mankso', 1212, 45.00, 0.00, 1, '2025-06-29 10:11:40', '2025-06-29 10:11:40'),
('79ef1d0c-5460-11f0-ac1d-047c163ac30e', 'f9697b43-8ce7-4315-a0e2-60898fe70c19', '7c03ad00-2d48-430a-9804-92341ce43c7a', 'lunch', '2025-06-29', 'mhbhvv', 1234, 142.00, 0.00, 1, '2025-06-28 20:42:58', '2025-06-28 20:42:58');

-- --------------------------------------------------------

--
-- Table structure for table `meal_participation`
--

CREATE TABLE `meal_participation` (
  `id` varchar(36) NOT NULL DEFAULT uuid(),
  `household_id` varchar(36) NOT NULL,
  `user_id` varchar(255) NOT NULL,
  `meal_date` date NOT NULL,
  `meal_type` enum('breakfast','lunch','dinner') NOT NULL,
  `participating` tinyint(1) DEFAULT 1,
  `reason` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `meal_participation`
--

INSERT INTO `meal_participation` (`id`, `household_id`, `user_id`, `meal_date`, `meal_type`, `participating`, `reason`, `created_at`, `updated_at`) VALUES
('2dda80e2-6a2e-11f0-bd11-047c163ac30e', 'b42a705d-e0e0-4ecf-8c44-efa05aca9e1c', 'd637358a-cbca-4c19-b929-a997f0aa2e74', '2025-07-26', 'breakfast', 0, 'khamuna cause i hate your cooking', '2025-07-26 14:38:21', '2025-07-26 14:38:21');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `sessionToken` varchar(255) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `expires` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `emailVerified` datetime DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `emailVerified`, `image`, `password`, `created_at`, `updated_at`) VALUES
('12ba575f-9eda-49c7-94d4-8ff2e5ed60ce', 'patowary', 'jani@gmail.com', NULL, NULL, '$2b$12$u.8AdR3FjmoIpwIR/j/tx.TmfQ01CpHThR5nKzx.SkmbLdoiA8vle', '2025-06-28 19:33:36', '2025-06-28 19:33:36'),
('22eaf314-3983-499f-b522-1f3226f703a9', 'test2', 'test2@gmail.com', NULL, NULL, '$2b$12$E8EpUTB8hu82IhCBww/UJuELuYT5AUC1slYz9gM53FQQl/oNT.RpO', '2025-07-25 21:50:56', '2025-07-25 21:50:56'),
('34f0d452-e20f-4419-ac36-0d83a5c09258', 'akask', 'admin@voting.com', NULL, NULL, '$2b$12$YSvTQOzHucuum.yFy0bVbu55cpMhHL97893HN3/x.D912JeoL3MrC', '2025-06-29 09:59:32', '2025-06-29 09:59:32'),
('7c03ad00-2d48-430a-9804-92341ce43c7a', 'SHEIKH ARAFAT RAHMAN SHOVO', '5arafatshovo@gmail.com', NULL, NULL, '$2b$12$MdXNc4l0rUnXSHmU9lCQCuhRkHYO5ID/eu7QBkhEpSj9M2/1147ZS', '2025-06-28 18:34:20', '2025-06-28 18:34:20'),
('d637358a-cbca-4c19-b929-a997f0aa2e74', 'test', 'test@gmail.com', NULL, NULL, '$2b$12$3AUmFocgENFw7n.yaUXVJuOTxPN/ZfxhWraSgo.q6yDIRugc5KUxa', '2025-07-25 21:50:19', '2025-07-25 21:50:19');

-- --------------------------------------------------------

--
-- Table structure for table `verification_tokens`
--

CREATE TABLE `verification_tokens` (
  `identifier` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `expires` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `accounts`
--
ALTER TABLE `accounts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `Account_provider_providerAccountId_key` (`provider`,`providerAccountId`),
  ADD KEY `userId` (`userId`);

--
-- Indexes for table `contributions`
--
ALTER TABLE `contributions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_household_user_date` (`household_id`,`user_id`,`contribution_date`);

--
-- Indexes for table `expenses`
--
ALTER TABLE `expenses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `paid_by` (`paid_by`),
  ADD KEY `category_id` (`category_id`),
  ADD KEY `idx_household_date` (`household_id`,`expense_date`);

--
-- Indexes for table `expense_categories`
--
ALTER TABLE `expense_categories`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `expense_splits`
--
ALTER TABLE `expense_splits`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_expense_user` (`expense_id`,`user_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `households`
--
ALTER TABLE `households`
  ADD PRIMARY KEY (`id`),
  ADD KEY `created_by` (`created_by`);

--
-- Indexes for table `household_members`
--
ALTER TABLE `household_members`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_household_user` (`household_id`,`user_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `invitations`
--
ALTER TABLE `invitations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `household_id` (`household_id`),
  ADD KEY `invited_by` (`invited_by`);

--
-- Indexes for table `meals`
--
ALTER TABLE `meals`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_household_user_date` (`household_id`,`user_id`,`meal_date`);

--
-- Indexes for table `meal_participation`
--
ALTER TABLE `meal_participation`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_participation` (`household_id`,`user_id`,`meal_date`,`meal_type`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_household_date_type` (`household_id`,`meal_date`,`meal_type`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sessionToken` (`sessionToken`),
  ADD KEY `userId` (`userId`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `verification_tokens`
--
ALTER TABLE `verification_tokens`
  ADD PRIMARY KEY (`identifier`,`token`),
  ADD UNIQUE KEY `token` (`token`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `contributions`
--
ALTER TABLE `contributions`
  ADD CONSTRAINT `contributions_ibfk_1` FOREIGN KEY (`household_id`) REFERENCES `households` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `contributions_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `expenses`
--
ALTER TABLE `expenses`
  ADD CONSTRAINT `expenses_ibfk_1` FOREIGN KEY (`household_id`) REFERENCES `households` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `expenses_ibfk_2` FOREIGN KEY (`paid_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `expenses_ibfk_3` FOREIGN KEY (`category_id`) REFERENCES `expense_categories` (`id`);

--
-- Constraints for table `expense_splits`
--
ALTER TABLE `expense_splits`
  ADD CONSTRAINT `expense_splits_ibfk_1` FOREIGN KEY (`expense_id`) REFERENCES `expenses` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `expense_splits_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `households`
--
ALTER TABLE `households`
  ADD CONSTRAINT `households_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `household_members`
--
ALTER TABLE `household_members`
  ADD CONSTRAINT `household_members_ibfk_1` FOREIGN KEY (`household_id`) REFERENCES `households` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `household_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `invitations`
--
ALTER TABLE `invitations`
  ADD CONSTRAINT `invitations_ibfk_1` FOREIGN KEY (`household_id`) REFERENCES `households` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `invitations_ibfk_2` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `meals`
--
ALTER TABLE `meals`
  ADD CONSTRAINT `meals_ibfk_1` FOREIGN KEY (`household_id`) REFERENCES `households` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `meals_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `meal_participation`
--
ALTER TABLE `meal_participation`
  ADD CONSTRAINT `meal_participation_ibfk_1` FOREIGN KEY (`household_id`) REFERENCES `households` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `meal_participation_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
