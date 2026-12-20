CREATE DATABASE IF NOT EXISTS fittrack_auth CHARACTER SET utf8mb4;
USE fittrack_auth;
CREATE TABLE IF NOT EXISTS users (
  id CHAR(32) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(254) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- MySQL returns the generated password once. Save it outside the project.
CREATE USER IF NOT EXISTS 'fittrack_app'@'localhost' IDENTIFIED BY RANDOM PASSWORD;
GRANT SELECT, INSERT ON fittrack_auth.users TO 'fittrack_app'@'localhost';
