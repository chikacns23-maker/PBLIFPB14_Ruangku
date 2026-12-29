-- RuangKu - database siap import (MySQL / MariaDB)
-- phpMyAdmin: tab Import > pilih file ini > Kirim/Go
-- Akun contoh: anisa.putri@kampus.ac.id / mahasiswa123  |  admin / admin123
-- Password disimpan sebagai hash bcrypt (cocok dengan password_verify() PHP)

CREATE DATABASE IF NOT EXISTS ruangku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ruangku;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS admin (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pengguna (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  nim VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  prodi VARCHAR(100) NOT NULL,
  foto MEDIUMTEXT NULL,
  password_hash VARCHAR(255) NOT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ruang (
  id VARCHAR(30) PRIMARY KEY,
  nama VARCHAR(100) NOT NULL UNIQUE,
  lokasi VARCHAR(150) NOT NULL,
  kapasitas SMALLINT UNSIGNED NOT NULL,
  jam_buka TIME NOT NULL DEFAULT '08:00:00',
  jam_tutup TIME NOT NULL DEFAULT '17:00:00',
  status ENUM('Tersedia','Digunakan') NOT NULL DEFAULT 'Tersedia',
  fasilitas VARCHAR(255) NOT NULL DEFAULT '',
  foto MEDIUMTEXT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reservasi (
  id VARCHAR(30) PRIMARY KEY,
  pengguna_id INT UNSIGNED NOT NULL,
  ruang_id VARCHAR(30) NOT NULL,
  tanggal DATE NOT NULL,
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  jumlah_orang SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  keperluan VARCHAR(150) NOT NULL DEFAULT 'Belajar kelompok',
  status ENUM('Menunggu','Disetujui','Ditolak','Dibatalkan') NOT NULL DEFAULT 'Menunggu',
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_jadwal (ruang_id, tanggal, jam_mulai),
  FOREIGN KEY (pengguna_id) REFERENCES pengguna(id) ON DELETE CASCADE,
  FOREIGN KEY (ruang_id) REFERENCES ruang(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT IGNORE INTO admin (id, username, nama, password_hash) VALUES
  (1, 'admin', 'Administrator', '$2y$10$StPmyUHCtpsZGtU/LvLlqeFXmUqPb.YYqXxMoM17Tgj.BiUeVbr.S');

INSERT IGNORE INTO pengguna (id, nama, nim, email, prodi, password_hash) VALUES
  (1, 'Anisa Putri', '2201040021', 'anisa.putri@kampus.ac.id', 'Sistem Informasi', '$2y$10$0H2Sq.O8nAsa67xoSUsKie5KvOKTXuwGcbhhL5OAODKsAitZw3gvy');

INSERT IGNORE INTO ruang (id, nama, lokasi, kapasitas, jam_buka, jam_tutup, status, fasilitas, foto) VALUES
  ('R-A1', 'Ruang A1', 'Gedung A · Lantai 1', 10, '08:00:00', '17:00:00', 'Tersedia', 'wifi,tv,colokan', 'kerja kelompok.jpg'),
  ('R-A2', 'Ruang A2', 'Gedung A · Lantai 2', 8, '08:00:00', '17:00:00', 'Tersedia', 'wifi,colokan', 'luas.jpg'),
  ('R-B1', 'Ruang B1', 'Gedung B · Lantai 1', 12, '08:00:00', '17:00:00', 'Digunakan', 'wifi,tv,colokan', 'kerja kelompok.jpg'),
  ('R-B2', 'Ruang B2', 'Gedung B · Lantai 2', 6, '08:00:00', '17:00:00', 'Tersedia', 'wifi,tv', 'luas.jpg'),
  ('R-C1', 'Ruang C1', 'Gedung C · Lantai 1', 16, '08:00:00', '17:00:00', 'Tersedia', 'wifi,tv,colokan', 'kerja kelompok.jpg'),
  ('R-D1', 'Ruang Diskusi', 'Perpustakaan · Lantai 2', 5, '08:00:00', '17:00:00', 'Digunakan', 'wifi,colokan', 'luas.jpg');

INSERT IGNORE INTO reservasi (id, pengguna_id, ruang_id, tanggal, jam_mulai, jam_selesai, jumlah_orang, status) VALUES
  ('RSV-01', 1, 'R-B1', '2025-09-26', '13:00:00', '15:00:00', 2, 'Menunggu'),
  ('RSV-02', 1, 'R-A1', '2025-09-25', '09:00:00', '11:00:00', 3, 'Disetujui');
