const KUNCI_DATA_RUANG_DAFTAR = "ruangkuDataRuang";
const KUNCI_RESERVASI_DAFTAR = "ruangkuReservasi";

const DATA_RUANG_DEFAULT = [
  {
    id: "R-A1",
    nama: "Ruang A1",
    lokasi: "Gedung A · Lantai 1",
    kapasitas: 10,
    jam: "08:00-17:00",
    status: "Tersedia",
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-A2",
    nama: "Ruang A2",
    lokasi: "Gedung A · Lantai 2",
    kapasitas: 8,
    jam: "08:00-17:00",
    status: "Tersedia",
    gambar: "luas.jpg"
  },
  {
    id: "R-B1",
    nama: "Ruang B1",
    lokasi: "Gedung B · Lantai 1",
    kapasitas: 12,
    jam: "08:00-17:00",
    status: "Digunakan",
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-B2",
    nama: "Ruang B2",
    lokasi: "Gedung B · Lantai 2",
    kapasitas: 6,
    jam: "08:00-17:00",
    status: "Tersedia",
    gambar: "luas.jpg"
  },
  {
    id: "R-C1",
    nama: "Ruang C1",
    lokasi: "Gedung C · Lantai 1",
    kapasitas: 16,
    jam: "08:00-17:00",
    status: "Tersedia",
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-D1",
    nama: "Ruang Diskusi",
    lokasi: "Perpustakaan · Lantai 2",
    kapasitas: 5,
    jam: "08:00-17:00",
    status: "Digunakan",
    gambar: "luas.jpg"
  }
];

let statusFilterAktif = "Semua";

function ambilDataRuang() {
  try {
    const raw = localStorage.getItem(KUNCI_DATA_RUANG_DAFTAR);
    if (!raw) {
      localStorage.setItem(KUNCI_DATA_RUANG_DAFTAR, JSON.stringify(DATA_RUANG_DEFAULT));
      return [...DATA_RUANG_DEFAULT];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : [...DATA_RUANG_DEFAULT];
  } catch (e) {
    return [...DATA_RUANG_DEFAULT];
  }
}

function pilihFilterStatusRuang(status, tombol) {
  statusFilterAktif = status;
  document.querySelectorAll(".btn-filter").forEach((btn) => btn.classList.remove("aktif"));
  if (tombol) tombol.classList.add("aktif");
  renderDaftarRuang();
}

function renderDaftarRuang() {
  const grid = document.getElementById("gridKartuRuang");
  if (!grid) return;

  const kataKunci = (document.getElementById("inputCariDaftarRuang")?.value || "").trim().toLowerCase();
  const semuaRuang = ambilDataRuang();

  const hasil = semuaRuang.filter((ruang) => {
    const statusRuang = String(ruang.status || "Tersedia");
    const cocokStatus =
      statusFilterAktif === "Semua" || statusRuang.toLowerCase() === statusFilterAktif.toLowerCase();

    const cocokCari =
      !kataKunci ||
      String(ruang.nama || "").toLowerCase().includes(kataKunci) ||
      String(ruang.lokasi || "").toLowerCase().includes(kataKunci) ||
      statusRuang.toLowerCase().includes(kataKunci);

    return cocokStatus && cocokCari;
  });

  if (!hasil.length) {
    grid.innerHTML = `<div class="kosong-ruang">Tidak ada ruang yang sesuai dengan filter atau pencarian.</div>`;
    return;
  }

  grid.innerHTML = hasil
    .map((ruang) => {
      const tersedia = String(ruang.status || "Tersedia").toLowerCase() === "tersedia";
      const gambar = ruang.gambar || (ruang.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");
      const urlPinjam = `pinjaman.html?ruang=${encodeURIComponent(ruang.nama)}`;

      return `
        <article class="kartu-ruang">
          <img
            src="${gambar}"
            alt="${ruang.nama}"
            class="foto-ruang"
            onerror="this.onerror=null; this.src='kerja kelompok.jpg';"
          />
          <div class="isi-kartu-ruang">
            <div class="baris-judul-ruang">
              <h2>${ruang.nama}</h2>
              <span class="status-ruang ${tersedia ? "tersedia" : "digunakan"}">
                ${tersedia ? "Tersedia" : "Digunakan"}
              </span>
            </div>
            <p class="lokasi-ruang">${ruang.lokasi || "Gedung Kampus"}</p>
            <div class="meta-ruang">
              <span>👥 Kapasitas ${ruang.kapasitas || 10} orang</span>
              <span>🕒 ${ruang.jam || "08:00-17:00"}</span>
            </div>
            <a
              href="${tersedia ? urlPinjam : "javascript:void(0)"}"
              class="tombol-pinjam-ruang ${tersedia ? "" : "nonaktif"}"
            >
              ${tersedia ? "Pinjam Ruang" : "Sedang Digunakan"}
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

function muatHeaderDanBadgeRuang() {
  const user = RuangAuth.userAktif();
  const nama = user ? user.nama : "";
  const inisial = RuangAuth.inisial(nama);

  const elNama = document.getElementById("namaProfilRuang");
  const elInisial = document.getElementById("inisialProfilRuang");
  if (elNama) elNama.textContent = nama;
  if (elInisial) elInisial.textContent = inisial;

  try {
    const reservasi = JSON.parse(localStorage.getItem(KUNCI_RESERVASI_DAFTAR) || "[]");
    const badge = document.getElementById("badgeReservasiRuang");
    if (badge && Array.isArray(reservasi)) {
      const milikSaya = reservasi.filter((r) => RuangAuth.milikUser(r, user) && r.kategori !== "riwayat");
      badge.textContent = String(milikSaya.length);
    }
  } catch (e) {
    // abaikan jika error parsing
  }
}

function bukaLoginAdminDariRuang() {
  window.location.href = "login-admin.html";
}

function tampilBantuanRuang() {
  alert("Butuh bantuan?\nSilakan hubungi pengelola ruang belajar kampus.");
}

function tampilNotifRuang() {
  alert("Belum ada notifikasi baru.");
}

document.addEventListener("DOMContentLoaded", function () {
  muatHeaderDanBadgeRuang();
  renderDaftarRuang();
});