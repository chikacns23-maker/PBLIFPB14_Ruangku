<?php
/* ==========================================================
   RuangKu — config.php
   Koneksi database + fungsi bantu yang dipakai semua file API.
   Sesuaikan 4 baris DB_* di bawah dengan server kamu.
   ========================================================== */

const DB_HOST = 'localhost';
const DB_NAME = 'ruangku';
const DB_USER = 'root';
const DB_PASS = '';            // XAMPP default: kosong. Laragon juga kosong.

const MAKS_DURASI_MENIT = 5 * 60;    // peminjaman paling lama 5 jam
const DURASI_SESI_USER  = 8 * 3600;   // 8 jam
const DURASI_SESI_ADMIN = 2 * 3600;   // 2 jam

date_default_timezone_set('Asia/Jakarta');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
                DB_USER, DB_PASS,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false,
                ]
            );
        } catch (PDOException $e) {
            gagal('Tidak bisa terhubung ke database. Cek pengaturan di api/config.php.', 500);
        }
    }
    return $pdo;
}

function kirim(array $data, int $kode = 200): void {
    http_response_code($kode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function gagal(string $pesan, int $kode = 400): void {
    kirim(['ok' => false, 'pesan' => $pesan], $kode);
}

/** Body JSON dari fetch/XHR. */
function input(): array {
    static $data = null;
    if ($data === null) {
        $data = json_decode(file_get_contents('php://input'), true);
        if (!is_array($data)) $data = $_POST;
    }
    return $data;
}

function wajibPost(): void {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') gagal('Metode tidak diizinkan.', 405);
}

/* ---------- sesi ---------- */
function idUserLogin(): ?int {
    if (empty($_SESSION['user_id']) || ($_SESSION['user_exp'] ?? 0) < time()) {
        unset($_SESSION['user_id'], $_SESSION['user_exp']);
        return null;
    }
    return (int) $_SESSION['user_id'];
}

function idAdminLogin(): ?int {
    if (empty($_SESSION['admin_id']) || ($_SESSION['admin_exp'] ?? 0) < time()) {
        unset($_SESSION['admin_id'], $_SESSION['admin_exp']);
        return null;
    }
    return (int) $_SESSION['admin_id'];
}

function wajibUser(): int {
    $id = idUserLogin();
    if (!$id) gagal('Sesi login habis. Silakan masuk lagi.', 401);
    return $id;
}

function wajibAdmin(): int {
    $id = idAdminLogin();
    if (!$id) gagal('Sesi admin habis. Silakan masuk lagi sebagai admin.', 401);
    return $id;
}

function ambilUser(int $id): ?array {
    $st = db()->prepare('SELECT id, nama, nim, email, prodi, foto FROM pengguna WHERE id = ?');
    $st->execute([$id]);
    $u = $st->fetch();
    if (!$u) return null;
    $u['id'] = (int) $u['id'];
    $u['foto'] = $u['foto'] ?? '';
    return $u;
}

function ambilAdmin(int $id): ?array {
    $st = db()->prepare('SELECT id, username, nama FROM admin WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: null;
}

/* ---------- akun mahasiswa (dipakai form Daftar dan panel admin) ---------- */
function buatPengguna(array $in): void {
    $nama  = trim((string) ($in['nama'] ?? ''));
    $nim   = trim((string) ($in['nim'] ?? ''));
    $prodi = trim((string) ($in['prodi'] ?? ''));
    $email = strtolower(trim((string) ($in['email'] ?? '')));
    $sandi = (string) ($in['password'] ?? '');

    if ($nama === '' || $nim === '' || $prodi === '' || $email === '') gagal('Semua kolom wajib diisi.', 200);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) gagal('Format email belum benar.', 200);
    if (strlen($sandi) < 6) gagal('Password minimal 6 karakter.', 200);
    if (mb_strlen($nama) > 100 || mb_strlen($nim) > 30 || mb_strlen($prodi) > 100 || strlen($email) > 120) {
        gagal('Isian terlalu panjang.', 200);
    }

    $st = db()->prepare('SELECT LOWER(email) = ? AS sama_email FROM pengguna WHERE LOWER(email) = ? OR LOWER(nim) = ? LIMIT 1');
    $st->execute([$email, $email, strtolower($nim)]);
    if ($row = $st->fetch()) {
        gagal($row['sama_email'] ? 'Email ini sudah terdaftar.' : 'NIM ini sudah terdaftar.', 200);
    }

    $st = db()->prepare('INSERT INTO pengguna (nama, nim, email, prodi, password_hash) VALUES (?, ?, ?, ?, ?)');
    $st->execute([$nama, $nim, $email, $prodi, password_hash($sandi, PASSWORD_DEFAULT)]);
}

/* ---------- format data untuk halaman ---------- */
const NAMA_BULAN = [1 => 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function tanggalIndo(string $iso): string {
    [$y, $m, $d] = array_map('intval', explode('-', $iso));
    return $d . ' ' . NAMA_BULAN[$m] . ' ' . $y;
}

/** Terima "2026-12-12", "12/12/2026", atau "12 Desember 2026" -> "2026-12-12". */
function normalisasiTanggal(string $teks): ?string {
    $t = trim($teks);
    $bulan = ['januari'=>1,'februari'=>2,'maret'=>3,'april'=>4,'mei'=>5,'juni'=>6,'juli'=>7,
        'agustus'=>8,'september'=>9,'oktober'=>10,'november'=>11,'desember'=>12,
        'january'=>1,'february'=>2,'march'=>3,'may'=>5,'june'=>6,'july'=>7,'august'=>8,
        'october'=>10,'december'=>12];
    if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $t, $m)) { $y=$m[1]; $mo=$m[2]; $d=$m[3]; }
    elseif (preg_match('/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/', $t, $m)) { $y=$m[3]; $mo=$m[2]; $d=$m[1]; }
    elseif (preg_match('/^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/', $t, $m) && isset($bulan[strtolower($m[2])])) {
        $y=$m[3]; $mo=$bulan[strtolower($m[2])]; $d=$m[1];
    } else return null;
    return checkdate((int)$mo, (int)$d, (int)$y) ? sprintf('%04d-%02d-%02d', $y, $mo, $d) : null;
}

function formatRuang(array $r): array {
    return [
        'id' => $r['id'],
        'nama' => $r['nama'],
        'lokasi' => $r['lokasi'],
        'kapasitas' => (int) $r['kapasitas'],
        'jam' => substr($r['jam_buka'], 0, 5) . '-' . substr($r['jam_tutup'], 0, 5),
        'status' => $r['status'],
        'fasilitas' => $r['fasilitas'] === '' ? [] : explode(',', $r['fasilitas']),
        'gambar' => $r['foto'] ?: 'kerja kelompok.jpg',
    ];
}
