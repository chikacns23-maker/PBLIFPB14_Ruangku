<?php
/* ==========================================================
   RuangKu — reservasi.php
   POST ?aksi=buat    {ruangId|ruang, tanggal, waktu, jumlahOrang, keperluan}  (mahasiswa)
   POST ?aksi=batal   {id}                                                     (mahasiswa, milik sendiri)
   POST ?aksi=status  {id, status: Menunggu|Disetujui|Ditolak|Dibatalkan}      (admin)
   ========================================================== */
require __DIR__ . '/config.php';
wajibPost();

$aksi = $_GET['aksi'] ?? '';
$in = input();
$pdo = db();

switch ($aksi) {
    case 'buat':
        $idUser = wajibUser();

        // Cari ruang lewat id, atau lewat nama kalau id tidak dikirim
        $st = $pdo->prepare('SELECT * FROM ruang WHERE id = ? OR LOWER(nama) = LOWER(?) LIMIT 1');
        $st->execute([(string) ($in['ruangId'] ?? ''), (string) ($in['ruang'] ?? '')]);
        $ruang = $st->fetch();
        if (!$ruang) gagal('Ruang tidak ditemukan.');
        if ($ruang['status'] !== 'Tersedia') gagal("{$ruang['nama']} sedang digunakan dan tidak bisa direservasi.");

        $tanggal = normalisasiTanggal((string) ($in['tanggal'] ?? ''));
        if (!$tanggal) gagal('Tanggal reservasi tidak valid.');
        if ($tanggal < date('Y-m-d')) gagal('Tanggal reservasi tidak boleh sebelum hari ini.');

        $waktu = preg_replace('/\s*[-–]\s*/u', ' - ', trim((string) ($in['waktu'] ?? '')));
        $pola = '/^((?:[01]\d|2[0-3]):[0-5]\d) - ((?:[01]\d|2[0-3]):[0-5]\d)$/';
        if (!preg_match($pola, $waktu, $m)) gagal('Jam mulai dan jam selesai tidak valid.');
        [, $mulai, $selesai] = $m;
        $durasi = (strtotime($selesai) - strtotime($mulai)) / 60;
        if ($durasi <= 0) gagal('Jam selesai harus setelah jam mulai.');
        if ($durasi > MAKS_DURASI_MENIT) gagal('Peminjaman paling lama 5 jam.');
        $buka = substr($ruang['jam_buka'], 0, 5);
        $tutup = substr($ruang['jam_tutup'], 0, 5);
        if ($mulai < $buka || $selesai > $tutup) gagal("{$ruang['nama']} hanya buka pukul $buka - $tutup.");

        $jumlah = (int) ($in['jumlahOrang'] ?? 1);
        if ($jumlah < 1) $jumlah = 1;
        if ($jumlah > (int) $ruang['kapasitas']) {
            gagal("Jumlah orang melebihi kapasitas {$ruang['nama']} ({$ruang['kapasitas']} orang).");
        }
        $keperluan = mb_substr(trim((string) ($in['keperluan'] ?? '')) ?: 'Belajar kelompok', 0, 150);

        $pdo->beginTransaction();
        // Kunci baris ruang supaya dua orang tidak bisa memesan jam yang sama bersamaan
        $pdo->prepare('SELECT id FROM ruang WHERE id = ? FOR UPDATE')->execute([$ruang['id']]);
        // Bentrok kalau rentang jamnya saling bertindihan
        $st = $pdo->prepare(
            "SELECT id FROM reservasi
             WHERE ruang_id = ? AND tanggal = ? AND jam_mulai < ? AND jam_selesai > ?
               AND status IN ('Menunggu', 'Disetujui')"
        );
        $st->execute([$ruang['id'], $tanggal, "$selesai:00", "$mulai:00"]);
        if ($st->fetch()) {
            $pdo->rollBack();
            gagal("Jam $waktu di {$ruang['nama']} pada tanggal itu bertabrakan dengan reservasi lain. Silakan pilih jam lain.");
        }

        $id = 'RSV-' . strtoupper(substr(bin2hex(random_bytes(8)), 0, 12));
        $st = $pdo->prepare(
            'INSERT INTO reservasi (id, pengguna_id, ruang_id, tanggal, jam_mulai, jam_selesai, jumlah_orang, keperluan, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $st->execute([$id, $idUser, $ruang['id'], $tanggal, "$mulai:00", "$selesai:00", $jumlah, $keperluan, 'Menunggu']);
        $pdo->commit();
        kirim(['ok' => true, 'id' => $id]);

    case 'batal':
        $idUser = wajibUser();
        $st = $pdo->prepare(
            "UPDATE reservasi SET status = 'Dibatalkan'
             WHERE id = ? AND pengguna_id = ? AND status IN ('Menunggu', 'Disetujui')"
        );
        $st->execute([(string) ($in['id'] ?? ''), $idUser]);
        if (!$st->rowCount()) gagal('Reservasi tidak ditemukan atau sudah tidak bisa dibatalkan.');
        kirim(['ok' => true]);

    case 'status':
        wajibAdmin();
        $status = (string) ($in['status'] ?? '');
        if (!in_array($status, ['Menunggu', 'Disetujui', 'Ditolak', 'Dibatalkan'], true)) gagal('Status tidak valid.');

        $st = $pdo->prepare('SELECT * FROM reservasi WHERE id = ?');
        $st->execute([(string) ($in['id'] ?? '')]);
        $r = $st->fetch();
        if (!$r) gagal('Reservasi tidak ditemukan.');

        // Saat menyetujui, pastikan tidak bentrok dengan reservasi lain yang sudah disetujui
        if ($status === 'Disetujui') {
            $st = $pdo->prepare(
                "SELECT 1 FROM reservasi WHERE id <> ? AND ruang_id = ? AND tanggal = ? AND jam_mulai < ? AND jam_selesai > ? AND status = 'Disetujui'"
            );
            $st->execute([$r['id'], $r['ruang_id'], $r['tanggal'], $r['jam_selesai'], $r['jam_mulai']]);
            if ($st->fetch()) gagal('Sudah ada reservasi lain yang disetujui di ruang dan jam yang sama.');
        }

        $pdo->prepare('UPDATE reservasi SET status = ? WHERE id = ?')->execute([$status, $r['id']]);
        kirim(['ok' => true]);

    default:
        gagal('Aksi tidak dikenal.');
}
