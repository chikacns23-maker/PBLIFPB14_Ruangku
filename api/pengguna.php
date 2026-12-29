<?php
/* ==========================================================
   RuangKu — pengguna.php (khusus admin)
   GET  : daftar mahasiswa yang sudah terdaftar
   POST {nama, nim, prodi, email, password} : tambah mahasiswa baru
   ========================================================== */
require __DIR__ . '/config.php';
wajibAdmin();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    buatPengguna(input());
    kirim(['ok' => true]);
}

// Password (hash) sengaja tidak ikut dikirim
$daftar = db()->query('SELECT nim, nama, email, prodi FROM pengguna ORDER BY dibuat_pada DESC, id DESC')->fetchAll();
kirim(['ok' => true, 'pengguna' => $daftar]);
