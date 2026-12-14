/*M!999999\- enable the sandbox mode */ 

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*M!100616 SET @OLD_NOTE_VERBOSITY=@@NOTE_VERBOSITY, NOTE_VERBOSITY=0 */;
DROP TABLE IF EXISTS `app_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_settings` (
  `setting_key` varchar(80) NOT NULL,
  `description` varchar(300) DEFAULT NULL,
  `scope` varchar(20) DEFAULT NULL,
  `setting_value` varchar(1000) DEFAULT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `batches` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `available_quantity` int(11) NOT NULL,
  `batch_number` varchar(50) NOT NULL,
  `demo` bit(1) NOT NULL,
  `expiry_date` date NOT NULL,
  `invoice_reference` varchar(80) DEFAULT NULL,
  `manufacturing_date` date DEFAULT NULL,
  `parent_batch_id` bigint(20) DEFAULT NULL,
  `received_date` date NOT NULL,
  `received_quantity` int(11) NOT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `status` enum('ACTIVE','BLOCKED','DEPLETED','QUARANTINE') NOT NULL,
  `unit_cost` decimal(12,2) NOT NULL,
  `version` bigint(20) DEFAULT NULL,
  `location_id` bigint(20) DEFAULT NULL,
  `product_id` bigint(20) NOT NULL,
  `supplier_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_batch_product_number_location` (`product_id`,`batch_number`,`location_id`),
  KEY `idx_batches_expiry` (`expiry_date`),
  KEY `idx_batches_product` (`product_id`),
  KEY `FKd6p1ek3e4hefnpkwe6g9w55o6` (`location_id`),
  KEY `FKkhukgaih29h4uw6j9w1kyt3t3` (`supplier_id`),
  CONSTRAINT `FKd6p1ek3e4hefnpkwe6g9w55o6` FOREIGN KEY (`location_id`) REFERENCES `storage_locations` (`id`),
  CONSTRAINT `FKjb38v1mk479a6t6ay2mewo03m` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `FKkhukgaih29h4uw6j9w1kyt3t3` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `active` bit(1) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `image_key` varchar(40) DEFAULT NULL,
  `name` varchar(80) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKt8o6pivur7nn124jehx7cygw5` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `active` bit(1) NOT NULL,
  `address` varchar(400) DEFAULT NULL,
  `business_name` varchar(150) NOT NULL,
  `contact_person` varchar(100) DEFAULT NULL,
  `customer_type` varchar(30) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `location` varchar(120) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_customers_name` (`business_name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `expenses` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `amount` decimal(14,2) NOT NULL,
  `category` varchar(40) NOT NULL,
  `demo` bit(1) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `expense_date` date NOT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_expense_date` (`expense_date`),
  KEY `FKko0thccfpwh1bj150j3d4kq7m` (`created_by`),
  CONSTRAINT `FKko0thccfpwh1bj150j3d4kq7m` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `audience` varchar(20) DEFAULT NULL,
  `link` varchar(200) DEFAULT NULL,
  `message` varchar(600) DEFAULT NULL,
  `is_read` bit(1) DEFAULT NULL,
  `ref_key` varchar(120) DEFAULT NULL,
  `severity` enum('CRITICAL','INFO','WARNING') NOT NULL,
  `title` varchar(200) NOT NULL,
  `type` varchar(30) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKcl2xh9ptyfo7q0u5v883drcs5` (`ref_key`),
  KEY `idx_notif_read` (`is_read`)
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `code` varchar(60) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `module_name` varchar(60) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK7lcb6glmvwlro3p2w2cewxtvd` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `active` bit(1) NOT NULL,
  `brand` varchar(80) DEFAULT NULL,
  `code` varchar(40) NOT NULL,
  `demo` bit(1) NOT NULL,
  `description` varchar(1000) DEFAULT NULL,
  `image_url` varchar(300) DEFAULT NULL,
  `min_stock` int(11) NOT NULL,
  `name` varchar(120) NOT NULL,
  `purchase_price` decimal(12,2) NOT NULL,
  `selling_price` decimal(12,2) NOT NULL,
  `category_id` bigint(20) NOT NULL,
  `unit_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK57ivhy5aj3qfmdvl6vxdfjs4p` (`code`),
  KEY `idx_products_name` (`name`),
  KEY `idx_products_category` (`category_id`),
  KEY `FKeex0i50vfsa5imebrfdiyhmp9` (`unit_id`),
  CONSTRAINT `FKeex0i50vfsa5imebrfdiyhmp9` FOREIGN KEY (`unit_id`) REFERENCES `units` (`id`),
  CONSTRAINT `FKog2rp4qthbtt2lfyhfo32lsw9` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `purchase_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_items` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `line_total` decimal(14,2) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `unit_cost` decimal(12,2) NOT NULL,
  `batch_id` bigint(20) DEFAULT NULL,
  `product_id` bigint(20) NOT NULL,
  `purchase_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK46gox976ch32n1wgm2ymxuuof` (`batch_id`),
  KEY `FKbwtjp8gfcre77l1mxverb6up0` (`product_id`),
  KEY `FKhcski0jcuja0o3vhb7o15yqvi` (`purchase_id`),
  CONSTRAINT `FK46gox976ch32n1wgm2ymxuuof` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`),
  CONSTRAINT `FKbwtjp8gfcre77l1mxverb6up0` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `FKhcski0jcuja0o3vhb7o15yqvi` FOREIGN KEY (`purchase_id`) REFERENCES `purchases` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `purchases`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchases` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `invoice_number` varchar(80) DEFAULT NULL,
  `purchase_date` date NOT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `status` enum('CANCELLED','COMPLETED') DEFAULT NULL,
  `total_amount` decimal(14,2) DEFAULT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  `supplier_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKal92jfnl4o3ueqvq8t6ivfdml` (`created_by`),
  KEY `FK9ho3w23v5du4x0hrp6rqs1wmh` (`supplier_id`),
  CONSTRAINT `FK9ho3w23v5du4x0hrp6rqs1wmh` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  CONSTRAINT `FKal92jfnl4o3ueqvq8t6ivfdml` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `returns` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `decided_at` datetime(6) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `inspection_note` varchar(300) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `reason` varchar(300) DEFAULT NULL,
  `return_date` date NOT NULL,
  `return_type` enum('CUSTOMER','SUPPLIER') NOT NULL,
  `status` enum('APPROVED','APPROVED_DISCARD','APPROVED_RESTOCK','PENDING','REJECTED') NOT NULL,
  `unit_cost` decimal(12,2) DEFAULT NULL,
  `unit_price` decimal(12,2) DEFAULT NULL,
  `approved_by` bigint(20) DEFAULT NULL,
  `batch_id` bigint(20) NOT NULL,
  `customer_id` bigint(20) DEFAULT NULL,
  `product_id` bigint(20) NOT NULL,
  `recorded_by` bigint(20) DEFAULT NULL,
  `supplier_id` bigint(20) DEFAULT NULL,
  `supply_item_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FKq4p5pn3hul2jv45p9dfrb8f7u` (`approved_by`),
  KEY `FK4mtk56buaui2cd0n0cxb8l8li` (`batch_id`),
  KEY `FK20832b5mejxv2me6dc62dqxx7` (`customer_id`),
  KEY `FKaettd8mv9u3kag3c5qum1p1gp` (`product_id`),
  KEY `FKlxty769grtm8rct2165v7fp5r` (`recorded_by`),
  KEY `FKq7xxot58yoaxs9h8v8bbbt3g7` (`supplier_id`),
  KEY `FK751stqlx1sr817ua2i9qw9jdp` (`supply_item_id`),
  CONSTRAINT `FK20832b5mejxv2me6dc62dqxx7` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  CONSTRAINT `FK4mtk56buaui2cd0n0cxb8l8li` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`),
  CONSTRAINT `FK751stqlx1sr817ua2i9qw9jdp` FOREIGN KEY (`supply_item_id`) REFERENCES `supply_items` (`id`),
  CONSTRAINT `FKaettd8mv9u3kag3c5qum1p1gp` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `FKlxty769grtm8rct2165v7fp5r` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKq4p5pn3hul2jv45p9dfrb8f7u` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKq7xxot58yoaxs9h8v8bbbt3g7` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `description` varchar(255) DEFAULT NULL,
  `name` enum('ADMIN','OWNER','STAFF') NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKofx66keruapi6vyqpv6f2or37` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `stock_audit_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_audit_items` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `applied` bit(1) NOT NULL,
  `difference` int(11) DEFAULT NULL,
  `physical_quantity` int(11) DEFAULT NULL,
  `reason` varchar(300) DEFAULT NULL,
  `system_quantity` int(11) DEFAULT NULL,
  `audit_id` bigint(20) NOT NULL,
  `batch_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK6inalh78atruw3jsrfahygw4e` (`audit_id`),
  KEY `FKkal44n0dqhrdjwwl28urfdjve` (`batch_id`),
  CONSTRAINT `FK6inalh78atruw3jsrfahygw4e` FOREIGN KEY (`audit_id`) REFERENCES `stock_audits` (`id`),
  CONSTRAINT `FKkal44n0dqhrdjwwl28urfdjve` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `stock_audits`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_audits` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `audit_date` date NOT NULL,
  `completed_at` datetime(6) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `status` enum('CANCELLED','COMPLETED','DRAFT') NOT NULL,
  `completed_by` bigint(20) DEFAULT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  `location_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FKhshx7koxj41ovqhylcpce1n0d` (`completed_by`),
  KEY `FKcfhsxp31566ewy99ck65q48gt` (`created_by`),
  KEY `FK4dec4712v8q1l2dc65f0j18xt` (`location_id`),
  CONSTRAINT `FK4dec4712v8q1l2dc65f0j18xt` FOREIGN KEY (`location_id`) REFERENCES `storage_locations` (`id`),
  CONSTRAINT `FKcfhsxp31566ewy99ck65q48gt` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKhshx7koxj41ovqhylcpce1n0d` FOREIGN KEY (`completed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `stock_movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_movements` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `change_quantity` int(11) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `movement_type` enum('ADJUSTMENT','AUDIT_CORRECTION','CUSTOMER_RETURN','DAMAGED','EXPIRED','REVERSAL','STOCK_IN','STOCK_OUT','SUPPLIER_RETURN','SUPPLY_CANCELLED','TRANSFER_IN','TRANSFER_OUT','WASTAGE') NOT NULL,
  `previous_quantity` int(11) DEFAULT NULL,
  `reason` varchar(500) DEFAULT NULL,
  `reference_id` bigint(20) DEFAULT NULL,
  `reference_type` varchar(40) DEFAULT NULL,
  `resulting_quantity` int(11) DEFAULT NULL,
  `reversal_of` bigint(20) DEFAULT NULL,
  `batch_id` bigint(20) NOT NULL,
  `product_id` bigint(20) NOT NULL,
  `user_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mov_created` (`created_at`),
  KEY `idx_mov_batch` (`batch_id`),
  KEY `idx_mov_type` (`movement_type`),
  KEY `FKjcaag8ogfjxpwmqypi1wfdaog` (`product_id`),
  KEY `FKfqq1iu0gt0la6ruk2o62bry5v` (`user_id`),
  CONSTRAINT `FKfqq1iu0gt0la6ruk2o62bry5v` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKjcaag8ogfjxpwmqypi1wfdaog` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `FKknflxm8nu08vs8bpwqdsv1rdo` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `stock_transfers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_transfers` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `quantity` int(11) NOT NULL,
  `remarks` varchar(300) DEFAULT NULL,
  `transfer_date` date NOT NULL,
  `from_location_id` bigint(20) DEFAULT NULL,
  `source_batch_id` bigint(20) NOT NULL,
  `target_batch_id` bigint(20) DEFAULT NULL,
  `to_location_id` bigint(20) NOT NULL,
  `user_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK5f8sk6abu87v17xntme5111xj` (`from_location_id`),
  KEY `FK3jwyui8j698h2msl194j04ove` (`source_batch_id`),
  KEY `FK680t4gs5y7awlintqbegwo11w` (`target_batch_id`),
  KEY `FKklkceokk3g4mhggu5htelh322` (`to_location_id`),
  KEY `FK216pvqtkdymv8dofcjhhhuwux` (`user_id`),
  CONSTRAINT `FK216pvqtkdymv8dofcjhhhuwux` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FK3jwyui8j698h2msl194j04ove` FOREIGN KEY (`source_batch_id`) REFERENCES `batches` (`id`),
  CONSTRAINT `FK5f8sk6abu87v17xntme5111xj` FOREIGN KEY (`from_location_id`) REFERENCES `storage_locations` (`id`),
  CONSTRAINT `FK680t4gs5y7awlintqbegwo11w` FOREIGN KEY (`target_batch_id`) REFERENCES `batches` (`id`),
  CONSTRAINT `FKklkceokk3g4mhggu5htelh322` FOREIGN KEY (`to_location_id`) REFERENCES `storage_locations` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `storage_locations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `storage_locations` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `active` bit(1) NOT NULL,
  `capacity` int(11) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `description` varchar(300) DEFAULT NULL,
  `max_temp` decimal(5,1) DEFAULT NULL,
  `min_temp` decimal(5,1) DEFAULT NULL,
  `name` varchar(80) NOT NULL,
  `type` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKaqdr0s56xjbrldb9dacmx68ge` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `active` bit(1) NOT NULL,
  `address` varchar(400) DEFAULT NULL,
  `contact_person` varchar(100) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `email` varchar(120) DEFAULT NULL,
  `name` varchar(150) NOT NULL,
  `payment_terms` varchar(120) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `products_supplied` varchar(500) DEFAULT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `supplies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `supplies` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `manual_allocation` bit(1) NOT NULL,
  `reference` varchar(80) DEFAULT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `status` enum('CANCELLED','COMPLETED') DEFAULT NULL,
  `supply_date` date NOT NULL,
  `total_amount` decimal(14,2) DEFAULT NULL,
  `total_cost` decimal(14,2) DEFAULT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  `customer_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_supplies_date` (`supply_date`),
  KEY `FKr2hpl2w5usv96qhqtwk69h70i` (`created_by`),
  KEY `FK5kdclwop0ncyoxon3gi01jvj1` (`customer_id`),
  CONSTRAINT `FK5kdclwop0ncyoxon3gi01jvj1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  CONSTRAINT `FKr2hpl2w5usv96qhqtwk69h70i` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `supply_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `supply_items` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `line_total` decimal(14,2) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `returned_quantity` int(11) DEFAULT NULL,
  `selling_price` decimal(12,2) NOT NULL,
  `unit_cost` decimal(12,2) NOT NULL,
  `batch_id` bigint(20) NOT NULL,
  `product_id` bigint(20) NOT NULL,
  `supply_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKtmjrbcitw12axm0io7wkyrvv7` (`batch_id`),
  KEY `FKody94mil78ux4ifaw8ei3whvj` (`product_id`),
  KEY `FK7890w11e8n5lsdnm00rtlkgie` (`supply_id`),
  CONSTRAINT `FK7890w11e8n5lsdnm00rtlkgie` FOREIGN KEY (`supply_id`) REFERENCES `supplies` (`id`),
  CONSTRAINT `FKody94mil78ux4ifaw8ei3whvj` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `FKtmjrbcitw12axm0io7wkyrvv7` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `support_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `support_tickets` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `description` varchar(2000) DEFAULT NULL,
  `priority` varchar(10) DEFAULT NULL,
  `response` varchar(2000) DEFAULT NULL,
  `status` enum('CLOSED','IN_PROGRESS','OPEN','RESOLVED') DEFAULT NULL,
  `subject` varchar(150) NOT NULL,
  `handled_by` bigint(20) DEFAULT NULL,
  `raised_by` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FKhjx6sy4cwqeaeyge4490mxfy4` (`handled_by`),
  KEY `FK49ganrunqoj5ouakm28lrome8` (`raised_by`),
  CONSTRAINT `FK49ganrunqoj5ouakm28lrome8` FOREIGN KEY (`raised_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKhjx6sy4cwqeaeyge4490mxfy4` FOREIGN KEY (`handled_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `system_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `details` text DEFAULT NULL,
  `level` varchar(10) NOT NULL,
  `message` varchar(1000) NOT NULL,
  `source` varchar(120) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sys_created` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `temperature_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `temperature_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `out_of_range` bit(1) NOT NULL,
  `recorded_at` datetime(6) NOT NULL,
  `remarks` varchar(300) DEFAULT NULL,
  `temperature` decimal(5,1) NOT NULL,
  `location_id` bigint(20) NOT NULL,
  `recorded_by` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_temp_recorded` (`recorded_at`),
  KEY `FKnytq6gcll5gdnuucmqsqnbijm` (`location_id`),
  KEY `FKq5r2qrdxfvwn4naduosx2fow0` (`recorded_by`),
  CONSTRAINT `FKnytq6gcll5gdnuucmqsqnbijm` FOREIGN KEY (`location_id`) REFERENCES `storage_locations` (`id`),
  CONSTRAINT `FKq5r2qrdxfvwn4naduosx2fow0` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `units` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `abbreviation` varchar(15) NOT NULL,
  `name` varchar(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKetw07nfppovq9p7ov8hcb38wy` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `user_activity_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_activity_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `action` varchar(60) NOT NULL,
  `details` varchar(1000) DEFAULT NULL,
  `ip_address` varchar(60) DEFAULT NULL,
  `module` varchar(60) DEFAULT NULL,
  `role` varchar(20) DEFAULT NULL,
  `user_id` bigint(20) DEFAULT NULL,
  `username` varchar(60) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_act_created` (`created_at`),
  KEY `idx_act_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=165 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_permissions` (
  `user_id` bigint(20) NOT NULL,
  `permission_id` bigint(20) NOT NULL,
  PRIMARY KEY (`user_id`,`permission_id`),
  KEY `FKq4qlrabt4s0etm9tfkoqfuib1` (`permission_id`),
  CONSTRAINT `FKkowxl8b2bngrxd1gafh13005u` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `FKq4qlrabt4s0etm9tfkoqfuib1` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `active` bit(1) NOT NULL,
  `demo` bit(1) NOT NULL,
  `email` varchar(120) DEFAULT NULL,
  `full_name` varchar(100) NOT NULL,
  `last_login_at` datetime(6) DEFAULT NULL,
  `must_change_password` bit(1) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `protected_account` bit(1) NOT NULL,
  `setup_completed` bit(1) NOT NULL,
  `username` varchar(60) NOT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  `role_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UKr43af9ap4edm43mmtq01oddj6` (`username`),
  KEY `idx_users_role` (`role_id`),
  KEY `FKibk1e3kaxy5sfyeekp8hbhnim` (`created_by`),
  CONSTRAINT `FKibk1e3kaxy5sfyeekp8hbhnim` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKp56c1712k691lhsyewcssf40f` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `wastage`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `wastage` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `decided_at` datetime(6) DEFAULT NULL,
  `decision_note` varchar(300) DEFAULT NULL,
  `demo` bit(1) NOT NULL,
  `estimated_loss` decimal(14,2) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `reason` enum('DAMAGED_PACKAGING','EXPIRED','MISSING_STOCK','OTHER','TEMPERATURE_DAMAGE','THAWED_SPOILED') NOT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `status` enum('APPROVED','PENDING','REJECTED') NOT NULL,
  `unit_cost` decimal(12,2) DEFAULT NULL,
  `wastage_date` date NOT NULL,
  `approved_by` bigint(20) DEFAULT NULL,
  `batch_id` bigint(20) NOT NULL,
  `product_id` bigint(20) NOT NULL,
  `reported_by` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_wastage_date` (`wastage_date`),
  KEY `FK2d7ieksgoi0w0ljxkca4d5jce` (`approved_by`),
  KEY `FKk2hq7k5olkr8uecq0g56xe2wy` (`batch_id`),
  KEY `FK3htatweqd2q1ekmafnjnx2g3l` (`product_id`),
  KEY `FKdu9r91seqy0tb7cyf4rvglp40` (`reported_by`),
  CONSTRAINT `FK2d7ieksgoi0w0ljxkca4d5jce` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FK3htatweqd2q1ekmafnjnx2g3l` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  CONSTRAINT `FKdu9r91seqy0tb7cyf4rvglp40` FOREIGN KEY (`reported_by`) REFERENCES `users` (`id`),
  CONSTRAINT `FKk2hq7k5olkr8uecq0g56xe2wy` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*M!100616 SET NOTE_VERBOSITY=@OLD_NOTE_VERBOSITY */;

