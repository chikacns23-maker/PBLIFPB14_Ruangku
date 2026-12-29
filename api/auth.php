<?php
/* ==========================================================
   RuangKu — auth.php
   POST ?aksi=login        {identitas, password}   (email atau NIM)
   POST ?aksi=daftar       {nama, nim, prodi, email, password}
   POST ?aksi=login_admin  {username, password}
   POST ?aksi=logout       (keluar akun mahasiswa)
   POST ?aksi=logout_admin (keluar mode admin)
   ========================================================== */
require __DIR__ . '/config.php';
wajibPost();

$aksi = $_GET['aksi'] ?? '';
$in = input();

switch ($aksi) {
    case 'login':
        $kunci = strtolower(trim((string) ($in['identitas'] ?? '')));
        $sandi = (string) ($in['password'] ?? '');
        $st = db()->prepare('SELECT id, password_hash FROM pengguna WHERE LOWER(email) = ? OR LOWER(nim) = ? LIMIT 1');
        $st->execute([$kunci, $kunci]);
        $u = $st->fetch();
        if (!$u || !password_verify($sandi, $u['password_hash'])) {
            gagal('Email/NIM atau password salah.', 200);
        }
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $u['id'];
        $_SESSION['user_exp'] = time() + DURASI_SESI_USER;
        kirim(['ok' => true, 'user' => ambilUser((int) $u['id'])]);

    case 'daftar':
        buatPengguna($in);
        kirim(['ok' => true]);

    case 'login_admin':
        $username = strtolower(trim((string) ($in['username'] ?? '')));
        $sandi = (string) ($in['password'] ?? '');
        $st = db()->prepare('SELECT id, password_hash FROM admin WHERE LOWER(username) = ? LIMIT 1');
        $st->execute([$username]);
        $a = $st->fetch();
        if (!$a || !password_verify($sandi, $a['password_hash'])) {
            gagal('Username atau password admin salah.', 200);
        }
        session_regenerate_id(true);
        $_SESSION['admin_id'] = (int) $a['id'];
        $_SESSION['admin_exp'] = time() + DURASI_SESI_ADMIN;
        kirim(['ok' => true, 'admin' => ambilAdmin((int) $a['id'])]);

    case 'logout':
        unset($_SESSION['user_id'], $_SESSION['user_exp']);
        kirim(['ok' => true]);

    case 'logout_admin':
        unset($_SESSION['admin_id'], $_SESSION['admin_exp']);
        kirim(['ok' => true]);

    default:
        gagal('Aksi tidak dikenal.');
}
