CREATE DATABASE IF NOT EXISTS `chart_demo_a`;
CREATE DATABASE IF NOT EXISTS `chart_demo_b`;
CREATE DATABASE IF NOT EXISTS `chart_demo_c`;

USE `chart_demo_a`;

CREATE TABLE IF NOT EXISTS `poetry_author` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `author_name` VARCHAR(100) NOT NULL,
  `dynasty` VARCHAR(40) DEFAULT NULL,
  `hometown` VARCHAR(80) DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Poetry Author Profiles';

CREATE TABLE IF NOT EXISTS `poems` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(120) NOT NULL,
  `author_name` VARCHAR(100) NOT NULL,
  `theme` VARCHAR(50) DEFAULT NULL,
  `line_count` INT DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Classic Poem Catalog';

TRUNCATE TABLE `poetry_author`;
INSERT INTO `poetry_author` (`author_name`, `dynasty`, `hometown`) VALUES
('Li Bai', 'Tang', 'Mianzhou'),
('Du Fu', 'Tang', 'Gong County'),
('Wang Wei', 'Tang', 'Puzhou'),
('Bai Juyi', 'Tang', 'Taiyuan'),
('Su Shi', 'Song', 'Meishan'),
('Li Qingzhao', 'Song', 'Jinan'),
('Xin Qiji', 'Song', 'Jinan'),
('Tao Yuanming', 'Jin', 'Xunyang'),
('Wen Tingyun', 'Tang', 'Taiyuan'),
('Meng Haoran', 'Tang', 'Xiangyang');

TRUNCATE TABLE `poems`;
INSERT INTO `poems` (`title`, `author_name`, `theme`, `line_count`) VALUES
('Quiet Night Thought', 'Li Bai', 'Homesickness', 4),
('Drinking Alone by Moonlight', 'Li Bai', 'Solitude', 16),
('Spring View', 'Du Fu', 'War', 8),
('Ascending the Heights', 'Du Fu', 'Autumn', 8),
('Deer Enclosure', 'Wang Wei', 'Landscape', 4),
('A Song of Everlasting Regret', 'Bai Juyi', 'Love', 120),
('Prelude to Water Melody', 'Su Shi', 'Moon', 95),
('Like a Dream', 'Li Qingzhao', 'Memory', 8),
('Broken Array', 'Xin Qiji', 'Patriotism', 14),
('Returning to Dwell in Gardens', 'Tao Yuanming', 'Rural Life', 24),
('Businessman', 'Wen Tingyun', 'Parting', 8),
('Spring Dawn', 'Meng Haoran', 'Season', 4),
('Bring in the Wine', 'Li Bai', 'Wine', 28),
('Cottage Broken by Autumn Wind', 'Du Fu', 'Suffering', 40),
('River Snow', 'Liu Zongyuan', 'Winter', 4);

USE `chart_demo_b`;

CREATE TABLE IF NOT EXISTS `events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `event_type` VARCHAR(60) NOT NULL,
  `severity` VARCHAR(20) NOT NULL,
  `service_name` VARCHAR(60) NOT NULL,
  `occurred_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='System Event Stream Log';

CREATE TABLE IF NOT EXISTS `session_log` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` VARCHAR(40) NOT NULL,
  `session_state` VARCHAR(30) NOT NULL,
  `ip_addr` VARCHAR(45) NOT NULL,
  `updated_at` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='User Session Snapshots';

TRUNCATE TABLE `events`;
INSERT INTO `events` (`event_type`, `severity`, `service_name`, `occurred_at`) VALUES
('api_request', 'info', 'gateway', '2026-08-21 09:00:00'),
('cache_miss', 'warn', 'redis-layer', '2026-08-21 09:01:10'),
('db_query_slow', 'warn', 'mysql-service', '2026-08-21 09:02:20'),
('mq_publish', 'info', 'rabbit-producer', '2026-08-21 09:03:30'),
('auth_failed', 'error', 'token-service', '2026-08-21 09:04:40'),
('kafka_produce', 'info', 'event-stream', '2026-08-21 09:05:50'),
('worker_retry', 'warn', 'order-worker', '2026-08-21 09:06:10'),
('api_request', 'info', 'gateway', '2026-08-21 09:07:15'),
('db_reconnect', 'info', 'mysql-service', '2026-08-21 09:08:25'),
('mq_consume', 'info', 'rabbit-consumer', '2026-08-21 09:09:35');

TRUNCATE TABLE `session_log`;
INSERT INTO `session_log` (`user_id`, `session_state`, `ip_addr`, `updated_at`) VALUES
('u1001', 'active', '10.0.0.11', '2026-08-21 09:00:10'),
('u1002', 'expired', '10.0.0.12', '2026-08-21 09:01:12'),
('u1003', 'active', '10.0.0.13', '2026-08-21 09:02:14'),
('u1004', 'active', '10.0.0.14', '2026-08-21 09:03:16'),
('u1005', 'blocked', '10.0.0.15', '2026-08-21 09:04:18'),
('u1006', 'active', '10.0.0.16', '2026-08-21 09:05:20'),
('u1007', 'expired', '10.0.0.17', '2026-08-21 09:06:22'),
('u1008', 'active', '10.0.0.18', '2026-08-21 09:07:24');

USE `chart_demo_c`;

CREATE TABLE IF NOT EXISTS `product` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sku` VARCHAR(40) NOT NULL,
  `product_name` VARCHAR(120) NOT NULL,
  `category` VARCHAR(60) NOT NULL,
  `unit_price` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Product Dimension Catalog';

CREATE TABLE IF NOT EXISTS `orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_no` VARCHAR(40) NOT NULL,
  `sku` VARCHAR(40) NOT NULL,
  `qty` INT NOT NULL,
  `order_amount` DECIMAL(12,2) NOT NULL,
  `order_date` DATE NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Order Transaction Facts';

TRUNCATE TABLE `product`;
INSERT INTO `product` (`sku`, `product_name`, `category`, `unit_price`) VALUES
('SKU-001', 'Ergonomic Keyboard', 'Electronics', 79.00),
('SKU-002', 'Noise-cancel Headset', 'Electronics', 129.00),
('SKU-003', 'Smart Desk Lamp', 'Home Office', 45.50),
('SKU-004', 'Notebook Pro A5', 'Stationery', 8.90),
('SKU-005', 'Gel Pen Set', 'Stationery', 12.50),
('SKU-006', 'Travel Mug 500ml', 'Lifestyle', 22.00),
('SKU-007', 'Yoga Mat Plus', 'Fitness', 35.00),
('SKU-008', 'Mini Bluetooth Speaker', 'Electronics', 55.00);

TRUNCATE TABLE `orders`;
INSERT INTO `orders` (`order_no`, `sku`, `qty`, `order_amount`, `order_date`) VALUES
('ORD-20260821-001', 'SKU-001', 2, 158.00, '2026-08-20'),
('ORD-20260821-002', 'SKU-002', 1, 129.00, '2026-08-20'),
('ORD-20260821-003', 'SKU-003', 3, 136.50, '2026-08-20'),
('ORD-20260821-004', 'SKU-004', 5, 44.50, '2026-08-21'),
('ORD-20260821-005', 'SKU-005', 4, 50.00, '2026-08-21'),
('ORD-20260821-006', 'SKU-006', 2, 44.00, '2026-08-21'),
('ORD-20260821-007', 'SKU-007', 2, 70.00, '2026-08-21'),
('ORD-20260821-008', 'SKU-008', 3, 165.00, '2026-08-21'),
('ORD-20260821-009', 'SKU-001', 1, 79.00, '2026-08-21'),
('ORD-20260821-010', 'SKU-003', 1, 45.50, '2026-08-21');
