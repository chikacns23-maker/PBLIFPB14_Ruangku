<?php
/* ==========================================================
   RuangKu — ruang.php (khusus admin)
   POST ?aksi=simpan {id?, nama, lokasi, kapasitas, jam "08:00-17:00",
                      status, fasilitas[], gambar}
        id ada di database = edit, id baru/kosong = tambah.
   POST ?aksi=hapus  {id}
   ========================================================== */
require __DIR__ . '/config.php';
wajibPost();
wajibAdmin();

$aksi = $_GET['aksi'] ?? '';
$in = input();
$pdo = db();

switch ($aksi) {
    case 'simpan':
        $id = trim((string) ($in['id'] ?? ''));
        if ($id === '' || !preg_match('/^[A-Za-z0-9_\-]{1,30}$/', $id)) {
            $id = 'R-' . strtoupper(substr(bin2hex(random_bytes(6)), 0, 8));
        }
        $nama = trim((string) ($in['nama'] ?? ''));
        $lokasi = trim((string) ($in['lokasi'] ?? ''));
        if ($nama === '' || $lokasi === '') gagal('Nama dan lokasi wajib diisi.');
        if (mb_strlen($nama) > 100 || mb_strlen($lokasi) > 150) gagal('Nama atau lokasi terlalu panjang.');

        $kapasitas = max(1, min(500, (int) ($in['kapasitas'] ?? 10)));
        $status = ($in['status'] ?? '') === 'Digunakan' ? 'Digunakan' : 'Tersedia';

        $jamBuka = '08:00'; $jamTutup = '17:00';
        if (preg_match('/^\s*(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})\s*$/u', (string) ($in['jam'] ?? ''), $m)) {
            $jamBuka = sprintf('%02d:%s', $m[1], $m[2]);
            $jamTutup = sprintf('%02d:%s', $m[3], $m[4]);
        }

        $bolehFasilitas = ['wifi', 'tv', 'colokan', 'ac', 'proyektor'];
        $fasilitas = array_values(array_intersect(
            $bolehFasilitas,
            array_map('strtolower', array_map('strval', (array) ($in['fasilitas'] ?? [])))
        ));

        // Foto: nama file bawaan atau data URL gambar hasil kompres di browser
        $gambar = (string) ($in['gambar'] ?? '');
        $fotoAman = preg_match('/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/', $gambar)
            || preg_match('/^[A-Za-z0-9 _\-.]+\.(jpe?g|png|webp)$/i', $gambar);
        if (!$fotoAman) $gambar = 'kerja kelompok.jpg';
        if (strlen($gambar) > 2_000_000) gagal('Foto terlalu besar.');

        $st = $pdo->prepare('SELECT 1 FROM ruang WHERE LOWER(nama) = LOWER(?) AND id <> ?');
        $st->execute([$nama, $id]);
        if ($st->fetch()) gagal('Nama ruang itu sudah dipakai.');

        $st = $pdo->prepare(
            'INSERT INTO ruang (id, nama, lokasi, kapasitas, jam_buka, jam_tutup, status, fasilitas, foto)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE nama = VALUES(nama), lokasi = VALUES(lokasi), kapasitas = VALUES(kapasitas),
               jam_buka = VALUES(jam_buka), jam_tutup = VALUES(jam_tutup), status = VALUES(status),
               fasilitas = VALUES(fasilitas), foto = VALUES(foto)'
        );
        $st->execute([$id, $nama, $lokasi, $kapasitas, "$jamBuka:00", "$jamTutup:00", $status, implode(',', $fasilitas), $gambar]);
        kirim(['ok' => true, 'id' => $id]);

    case 'hapus':
        $st = $pdo->prepare('DELETE FROM ruang WHERE id = ?');
        $st->execute([(string) ($in['id'] ?? '')]);
        kirim(['ok' => true]);

    default:
        gagal('Aksi tidak dikenal.');
}
