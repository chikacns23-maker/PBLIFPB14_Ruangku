<?php
/* ==========================================================
   RuangKu — data.php
   GET: sesi yang aktif + daftar ruang + daftar reservasi.
   - Admin melihat semua reservasi lengkap.
   - Mahasiswa melihat reservasinya sendiri lengkap, dan reservasi
     orang lain hanya sebatas ruang/tanggal/jam (untuk cek jadwal).
   ========================================================== */
require __DIR__ . '/config.php';

$idUser = idUserLogin();
$idAdmin = idAdminLogin();
$user = $idUser ? ambilUser($idUser) : null;
$admin = $idAdmin ? ambilAdmin($idAdmin) : null;
if ($idUser && !$user) { unset($_SESSION['user_id']); $idUser = null; }

$ruang = array_map('formatRuang', db()->query('SELECT * FROM ruang ORDER BY nama')->fetchAll());

$reservasi = [];
if ($user || $admin) {
    $baris = db()->query(
        'SELECT r.*, p.nama AS nama_peminjam, p.email AS email_peminjam,
                ru.nama AS nama_ruang, ru.foto AS foto_ruang
         FROM reservasi r
         JOIN pengguna p ON p.id = r.pengguna_id
         JOIN ruang ru ON ru.id = r.ruang_id
         ORDER BY r.dibuat_pada DESC, r.id DESC'
    )->fetchAll();

    $hariIni = date('Y-m-d');
    foreach ($baris as $r) {
        $milik = $user && (int) $r['pengguna_id'] === $user['id'];
        $lengkap = $milik || $admin;
        $selesai = in_array($r['status'], ['Ditolak', 'Dibatalkan'], true) || $r['tanggal'] < $hariIni;
        $jumlah = (int) $r['jumlah_orang'];

        $item = [
            'id' => $r['id'],
            'milik' => (bool) $milik,
            'ruangId' => $r['ruang_id'],
            'ruang' => $r['nama_ruang'],
            'tanggal' => tanggalIndo($r['tanggal']),
            'waktu' => substr($r['jam_mulai'], 0, 5) . ' - ' . substr($r['jam_selesai'], 0, 5),
            'status' => $r['status'],
            'kategori' => $selesai ? 'riwayat' : 'aktif',
            'gambar' => $r['foto_ruang'] ?: 'kerja kelompok.jpg',
        ];
        if ($lengkap) {
            $item += [
                'userId' => $r['email_peminjam'],
                'peminjam' => $r['nama_peminjam'],
                'rolePeminjam' => 'Mahasiswa',
                'jumlahOrang' => $jumlah,
                'jumlahLabel' => "$jumlah orang",
                'kapasitas' => "$jumlah orang",
                'keperluan' => $r['keperluan'],
            ];
        } else {
            $item['userId'] = '-';
        }
        $reservasi[] = $item;
    }
}

kirim([
    'ok' => true,
    'user' => $user,
    'admin' => $admin,
    'userExp' => $user ? $_SESSION['user_exp'] * 1000 : null,
    'adminExp' => $admin ? $_SESSION['admin_exp'] * 1000 : null,
    'ruang' => $ruang,
    'reservasi' => $reservasi,
]);
