const KEY_DATA_RESERVASI = "ruangkuReservasi";
const KEY_PILIH_RUANG = "ruangku_pilih_ruang";

const RESERVASI_AWAL = [
  {
    id: "RSV-01",
    ruangId: "R-A1",
    ruang: "Ruang A1",
    tanggal: "25 September 2025",
    waktu: "09:00 - 11:00",
    kapasitas: "3 orang",
    status: "Reservasi aktif",
    kategori: "aktif",
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "RSV-02",
    ruangId: "R-B1",
    ruang: "Ruang B1",
    tanggal: "26 September 2025",
    waktu: "13:00 - 15:00",
    kapasitas: "2 orang",
    status: "Menunggu konfirmasi",
    kategori: "aktif",
    gambar: "kerja kelompok.jpg"
  }
];

let tabAktif = "aktif";

function ambilReservasi() {
  try {
    const raw = localStorage.getItem(KEY_DATA_RESERVASI);
    if (!raw) {
      localStorage.setItem(KEY_DATA_RESERVASI, JSON.stringify(RESERVASI_AWAL));
      return [...RESERVASI_AWAL];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...RESERVASI_AWAL];
  } catch (e) {
    return [...RESERVASI_AWAL];
  }
}

function simpanReservasi(data) {
  localStorage.setItem(KEY_DATA_RESERVASI, JSON.stringify(data));
}

// Hanya reservasi milik pengguna yang sedang login
function ambilReservasiSaya() {
  const user = RuangAuth.userAktif();
  return ambilReservasi().filter((item) => RuangAuth.milikUser(item, user));
}

function updateBadge() {
  const semua = ambilReservasiSaya();
  const jumlahAktif = semua.filter((item) => item.kategori === "aktif").length;

  const badgeSidebar = document.getElementById("badgeReservasi");
  const badgeTab = document.getElementById("badgeTabAktif");
  if (badgeSidebar) badgeSidebar.textContent = String(jumlahAktif);
  if (badgeTab) badgeTab.textContent = String(jumlahAktif);
}

function gantiTab(tab) {
  tabAktif = tab;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  renderReservasi();
}

function renderReservasi() {
  const container = document.getElementById("daftarReservasi");
  if (!container) return;

  updateBadge();

  const keyword = (document.getElementById("inputCariReservasi")?.value || "").trim().toLowerCase();
  const semua = ambilReservasiSaya();

  const hasil = semua.filter((item) => {
    const cocokTab = item.kategori === tabAktif;
    const cocokNama = (item.ruang || "").toLowerCase().includes(keyword);
    const cocokTgl = (item.tanggal || "").toLowerCase().includes(keyword);
    return cocokTab && (cocokNama || cocokTgl);
  });

  if (!hasil.length) {
    container.innerHTML = `<div class="empty-state">Belum ada reservasi pada tab ${tabAktif}.</div>`;
    return;
  }

  container.innerHTML = hasil
    .map((item) => {
      // Pakai foto ruang yang terbaru (termasuk hasil upload admin)
      let daftarRuang = [];
      try {
        daftarRuang = JSON.parse(localStorage.getItem("ruangkuDataRuang") || "[]");
      } catch (e) {}
      const ruangNya = daftarRuang.find((r) => r.nama === item.ruang);
      const gambarAman = ruangNya?.gambar || item.gambar || (item.ruang === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");
      const dibatalkan = item.kategori === "riwayat" && /batal/i.test(item.status || "");

      return `
        <article class="res-card">
          <div class="res-left">
            <img
              src="${gambarAman}"
              alt="Foto ${item.ruang}"
              class="res-thumb"
              onerror="this.onerror=null; this.src='kerja kelompok.jpg';"
            />
            <div class="res-info">
              <h3>${item.ruang}</h3>
              <div class="res-meta">
                <span>📅 ${item.tanggal}</span>
                <span>🕒 ${item.waktu}</span>
                <span>👥 ${item.kapasitas}</span>
              </div>
              <div class="res-status ${dibatalkan ? "cancelled" : ""}">● ${item.status}</div>
            </div>
          </div>
          <div class="res-actions">
            <button type="button" class="btn-detail-outline" onclick="lihatDetailReservasi('${item.id}')">
              Detail
            </button>
            ${
              item.kategori === "aktif"
                ? `<button type="button" class="btn-cancel-outline" onclick="batalkanReservasi('${item.id}')">Batalkan</button>`
                : ""
            }
          </div>
        </article>
      `;
    })
    .join("");
}

function lihatDetailReservasi(id) {
  const item = ambilReservasi().find((r) => String(r.id) === String(id));
  if (!item) return;
  alert(
    `Detail Reservasi\n` +
      `Ruang: ${item.ruang}\n` +
      `Tanggal: ${item.tanggal}\n` +
      `Jam: ${item.waktu}\n` +
      `Kapasitas: ${item.kapasitas}\n` +
      `Status: ${item.status}`
  );
}

function batalkanReservasi(id) {
  if (!confirm("Batalkan reservasi ini?")) return;
  const updated = ambilReservasi().map((item) =>
    String(item.id) === String(id)
      ? { ...item, kategori: "riwayat", status: "Dibatalkan" }
      : item
  );
  simpanReservasi(updated);
  renderReservasi();
}

function bukaBuatReservasi() {
  localStorage.setItem(KEY_PILIH_RUANG, "R-A1");
  window.location.href = "pinjaman.html";
}

function bukaModeAdmin() {
  window.location.href = "login-admin.html";
}

function bukaBantuan() {
  alert("Butuh bantuan?\nSilakan hubungi pengelola ruang belajar kampus.");
}

function tampilkanNotif() {
  alert("Belum ada notifikasi baru.");
}

function muatInfoPengguna() {
  const user = RuangAuth.userAktif();
  const nama = user ? user.nama : "";
  const inisial = RuangAuth.inisial(nama);

  const topNama = document.getElementById("namaTopbar");
  if (topNama) topNama.textContent = nama;

  const topInisial = document.getElementById("inisialUser");
  if (topInisial) topInisial.textContent = inisial;
}

document.addEventListener("DOMContentLoaded", function () {
  muatInfoPengguna();
  renderReservasi();
});