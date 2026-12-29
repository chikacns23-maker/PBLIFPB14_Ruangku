const KEY_DATA_RUANG = "ruangkuDataRuang";
const KEY_DATA_RESERVASI = "ruangkuReservasi";
const KEY_PILIH_RUANG = "ruangku_pilih_ruang";

const FALLBACK_RUANG = [
  {
    id: "R-A1",
    nama: "Ruang A1",
    lokasi: "Gedung A · Lantai 1",
    kapasitas: 10,
    status: "Tersedia",
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-A2",
    nama: "Ruang A2",
    lokasi: "Gedung A · Lantai 2",
    kapasitas: 8,
    status: "Tersedia",
    gambar: "luas.jpg"
  },
  {
    id: "R-B1",
    nama: "Ruang B1",
    lokasi: "Gedung B · Lantai 1",
    kapasitas: 12,
    status: "Digunakan",
    gambar: "kerja kelompok.jpg"
  }
];

let ruangTerpilih = FALLBACK_RUANG[0];

function ambilSemuaRuang() {
  try {
    const raw = localStorage.getItem(KEY_DATA_RUANG);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length ? parsed : FALLBACK_RUANG;
  } catch (e) {
    return FALLBACK_RUANG;
  }
}

function muatDetailRuang() {
  const params = new URLSearchParams(window.location.search);
  const idDariUrl = params.get("id");
  const idDariStorage = localStorage.getItem(KEY_PILIH_RUANG);
  const targetId = idDariUrl || idDariStorage || "R-A1";

  const semuaRuang = ambilSemuaRuang();
  const namaDariUrl = params.get("ruang");
  ruangTerpilih =
    semuaRuang.find((r) => r.nama === namaDariUrl) ||
    semuaRuang.find((r) => String(r.id) === String(targetId)) ||
    semuaRuang[0];

  const fotoEl = document.getElementById("fotoRuang");
  if (fotoEl) {
    fotoEl.src =
      ruangTerpilih.gambar ||
      (ruangTerpilih.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");
  }

  const namaEl = document.getElementById("namaRuang");
  if (namaEl) namaEl.textContent = ruangTerpilih.nama || "Ruang A1";

  const lokasiEl = document.getElementById("lokasiRuang");
  if (lokasiEl) lokasiEl.textContent = ruangTerpilih.lokasi || "Gedung A · Lantai 1";

  const kapEl = document.getElementById("kapasitasRuang");
  const maxKap = Number(ruangTerpilih.kapasitas) || 10;
  if (kapEl) kapEl.textContent = `${maxKap} orang`;

  const inputJumlah = document.getElementById("inputJumlahOrang");
  if (inputJumlah) inputJumlah.max = String(maxKap);

  const statusEl = document.getElementById("statusRuangBadge");
  if (statusEl) statusEl.textContent = ruangTerpilih.status || "Tersedia";

  // Set default tanggal ke hari ini
  const inputTgl = document.getElementById("inputTanggal");
  if (inputTgl && !inputTgl.value) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    inputTgl.value = `${yyyy}-${mm}-${dd}`;
  }
  const perbaruiInfo = () => {
    document.getElementById("infoJam").textContent = RuangJam.info(ruangTerpilih, inputTgl.value);
  };
  inputTgl.onchange = perbaruiInfo;
  perbaruiInfo();
}

function formatTanggalIndo(isoDate) {
  if (!isoDate) return "25 September 2025";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(dateObj);
}

function submitReservasi(event) {
  event.preventDefault();

  const tanggalRaw = document.getElementById("inputTanggal")?.value || "";
  const mulai = document.getElementById("inputMulai").value;
  const selesai = document.getElementById("inputSelesai").value;
  const waktu = `${mulai} - ${selesai}`;
  const jumlah = document.getElementById("inputJumlahOrang")?.value || "3";
  const keperluan = document.getElementById("inputKeperluan")?.value || "Belajar kelompok";

  const user = RuangAuth.userAktif();
  if (!user) {
    window.location.replace("login.html?next=pinjaman.html");
    return;
  }

  const salah = RuangJam.cek(ruangTerpilih, tanggalRaw, mulai, selesai);
  if (salah) return alert(salah);

  const reservasiBaru = {
    id: `RSV-${Date.now()}`,
    userId: user.email,
    peminjam: user.nama,
    rolePeminjam: "Mahasiswa",
    ruangId: ruangTerpilih.id,
    ruang: ruangTerpilih.nama,
    tanggal: formatTanggalIndo(tanggalRaw),
    waktu: waktu,
    kapasitas: `${jumlah} orang`,
    keperluan: keperluan,
    status: "Menunggu konfirmasi",
    kategori: "aktif",
    gambar: RuangFoto.ringkas(ruangTerpilih.gambar || "kerja kelompok.jpg")
  };

  let daftarLama = [];
  try {
    const raw = localStorage.getItem(KEY_DATA_RESERVASI);
    daftarLama = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(daftarLama)) daftarLama = [];
  } catch (e) {
    daftarLama = [];
  }

  daftarLama.unshift(reservasiBaru);
  localStorage.setItem(KEY_DATA_RESERVASI, JSON.stringify(daftarLama));

  window.location.href = "reservasi-saya.html";
}

function kembaliKeDaftar() {
  window.location.href = "daftar-ruang.html";
}

document.addEventListener("DOMContentLoaded", muatDetailRuang);