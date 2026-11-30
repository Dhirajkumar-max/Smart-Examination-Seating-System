-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: smart_exam_seating
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `benches`
--

DROP TABLE IF EXISTS `benches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `benches` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `row_number` int NOT NULL,
  `bench_number` int NOT NULL,
  `seats_count` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_benches_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `benches`
--

LOCK TABLES `benches` WRITE;
/*!40000 ALTER TABLE `benches` DISABLE KEYS */;
INSERT INTO `benches` VALUES (2,1,1,1,3),(3,1,1,2,3),(4,1,1,3,3),(5,1,1,4,3),(6,1,1,5,3),(7,1,1,6,3),(8,1,1,7,3),(9,1,1,8,3),(10,1,2,1,3),(11,1,2,2,3),(12,1,2,3,3),(13,1,2,4,3),(14,1,2,5,3),(15,1,2,6,3),(16,1,2,7,3),(17,1,2,8,3),(18,1,3,1,3),(19,1,3,2,3),(20,1,3,3,3),(21,1,3,4,3),(22,1,3,5,3),(23,1,3,6,3),(24,1,3,7,3),(25,1,3,8,3),(26,1,4,1,3),(27,1,4,2,3),(28,1,4,3,3),(29,1,4,4,3),(30,1,4,5,3),(31,1,4,6,3),(32,1,4,7,3),(33,1,4,8,3),(34,1,5,1,3),(35,1,5,2,3),(36,1,5,3,3),(37,1,5,4,3),(38,1,5,5,3),(39,1,5,6,3),(40,1,5,7,3),(41,1,5,8,3);
/*!40000 ALTER TABLE `benches` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-22 18:36:21
