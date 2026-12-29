<?php
/* ==========================================================
   RuangKu — profil.php (mahasiswa yang sedang login)
   POST {nama, nim, prodi, foto}   — email tidak bisa diubah.
   foto: data URL gambar, atau "" untuk menghapus foto.
   ========================================================== */
require __DIR__ . '/config.php';
wajibPost();
$idUser = wajibUser();
$in = input();

$user = ambilUser($idUser);
$nama  = trim((string) ($in['nama'] ?? $user['nama']));
$nim   = trim((string) ($in['nim'] ?? $user['nim']));
$prodi = trim((string) ($in['prodi'] ?? $user['prodi']));
$foto  = (string) ($in['foto'] ?? $user['foto']);

if ($nama === '' || $nim === '' || $prodi === '') gagal('Nama, NIM, dan program studi wajib diisi.');
if (mb_strlen($nama) > 100 || mb_strlen($nim) > 30 || mb_strlen($prodi) > 100) gagal('Isian terlalu panjang.');
if ($foto !== '' && !preg_match('/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/', $foto)) {
    gagal('Format foto tidak didukung.');
}
if (strlen($foto) > 1_000_000) gagal('Foto terlalu besar.');

$st = db()->prepare('SELECT 1 FROM pengguna WHERE LOWER(nim) = LOWER(?) AND id <> ?');
$st->execute([$nim, $idUser]);
if ($st->fetch()) gagal('NIM itu sudah dipakai akun lain.');

$st = db()->prepare('UPDATE pengguna SET nama = ?, nim = ?, prodi = ?, foto = ? WHERE id = ?');
$st->execute([$nama, $nim, $prodi, $foto === '' ? null : $foto, $idUser]);
kirim(['ok' => true, 'user' => ambilUser($idUser)]);
