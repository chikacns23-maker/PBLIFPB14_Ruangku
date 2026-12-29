const KEY_RUANG_BERANDA = "ruangkuDataRuang";
const KEY_RESERVASI_BERANDA = "ruangkuReservasi";

// Sama dengan data bawaan panel admin supaya semua halaman melihat daftar ruang yang sama
const RUANG_DEFAULT_BERANDA = [
  { id: "R-A1", nama: "Ruang A1", lokasi: "Gedung A · Lantai 1", kapasitas: 10, jam: "08:00-17:00", status: "Tersedia", fasilitas: ["wifi", "tv", "colokan"], gambar: "kerja kelompok.jpg" },
  { id: "R-A2", nama: "Ruang A2", lokasi: "Gedung A · Lantai 2", kapasitas: 8, jam: "08:00-17:00", status: "Tersedia", fasilitas: ["wifi", "colokan"], gambar: "luas.jpg" },
  { id: "R-B1", nama: "Ruang B1", lokasi: "Gedung B · Lantai 1", kapasitas: 12, jam: "08:00-17:00", status: "Digunakan", fasilitas: ["wifi", "tv", "colokan"], gambar: "kerja kelompok.jpg" },
  { id: "R-B2", nama: "Ruang B2", lokasi: "Gedung B · Lantai 2", kapasitas: 6, jam: "08:00-17:00", status: "Tersedia", fasilitas: ["wifi", "tv"], gambar: "luas.jpg" },
  { id: "R-C1", nama: "Ruang C1", lokasi: "Gedung C · Lantai 1", kapasitas: 16, jam: "08:00-17:00", status: "Tersedia", fasilitas: ["wifi", "tv", "colokan"], gambar: "kerja kelompok.jpg" },
  { id: "R-D1", nama: "Ruang Diskusi", lokasi: "Perpustakaan · Lantai 2", kapasitas: 5, jam: "08:00-17:00", status: "Digunakan", fasilitas: ["wifi", "colokan"], gambar: "luas.jpg" }
];

const NAMA_FASILITAS = { wifi: "WiFi", tv: "TV", colokan: "Colokan", ac: "AC", proyektor: "Proyektor" };

let ruangAktifModal = null;

/* ---------- util ---------- */
function esc(teks) {
  return String(teks == null ? "" : teks).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function hariIniISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function namaFasilitas(f) {
  const kunci = String(f).toLowerCase();
  return NAMA_FASILITAS[kunci] || f;
}

/* ---------- data ---------- */
function ambilDataRuangBeranda() {
  try {
    const raw = localStorage.getItem(KEY_RUANG_BERANDA);
    if (!raw) {
      localStorage.setItem(KEY_RUANG_BERANDA, JSON.stringify(RUANG_DEFAULT_BERANDA));
      return [...RUANG_DEFAULT_BERANDA];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : [...RUANG_DEFAULT_BERANDA];
  } catch (e) {
    return [...RUANG_DEFAULT_BERANDA];
  }
}

function ambilReservasiBeranda() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY_RESERVASI_BERANDA) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function perbaruiStatistikBeranda(semuaRuang) {
  const total = semuaRuang.length;
  const tersedia = semuaRuang.filter(
    (r) => String(r.status || "Tersedia").trim().toLowerCase() === "tersedia"
  ).length;

  const elTotal = document.getElementById("heroTotalRuang");
  const elTersedia = document.getElementById("heroRuangTersedia");
  if (elTotal) elTotal.textContent = String(total);
  if (elTersedia) elTersedia.textContent = String(tersedia);

  // Badge hanya menghitung reservasi aktif milik pengguna yang sedang login
  const badge = document.getElementById("badgeReservasiBeranda");
  if (badge) {
    const user = RuangAuth.userAktif();
    const milikSaya = ambilReservasiBeranda().filter(
      (r) => RuangAuth.milikUser(r, user) && reservasiMasihAktif(r)
    );
    badge.textContent = String(milikSaya.length);
  }
}

/* ---------- pencarian & filter ---------- */
function bacaFilterBeranda() {
  const kataMentah = (document.getElementById("inputCariBeranda")?.value || "").trim();
  const status = document.getElementById("filterStatus")?.value || "semua";
  let tanggal = document.getElementById("filterTanggal")?.value || "";
  let kata = kataMentah;

  // Kalau yang diketik di kotak cari berupa tanggal (mis. "12 Desember 2026"), pakai sebagai filter tanggal
  const tanggalDariKata = normalisasiTanggal(kataMentah);
  if (!tanggal && tanggalDariKata) {
    tanggal = tanggalDariKata;
    kata = "";
  }

  return { kata, tanggal, status, aktif: Boolean(kata || tanggal || status !== "semua") };
}

function onSaringBeranda() {
  renderRuangTersediaBeranda();
  const filter = bacaFilterBeranda();
  const bagian = document.getElementById("daftar-ruang");
  if (filter.aktif && bagian && bagian.getBoundingClientRect().top > window.innerHeight * 0.5) {
    bagian.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function resetFilterBeranda() {
  const cari = document.getElementById("inputCariBeranda");
  const tgl = document.getElementById("filterTanggal");
  const st = document.getElementById("filterStatus");
  if (cari) cari.value = "";
  if (tgl) tgl.value = "";
  if (st) st.value = "semua";
  renderRuangTersediaBeranda();
}

function renderRuangTersediaBeranda() {
  const wadah = document.getElementById("gridRuangTersedia");
  if (!wadah) return;

  const semuaRuang = ambilDataRuangBeranda();
  const semuaReservasi = ambilReservasiBeranda();
  perbaruiStatistikBeranda(semuaRuang);

  const filter = bacaFilterBeranda();
  const hasil = saringRuang(semuaRuang, semuaReservasi, filter);
  // Tanpa filter: tampilkan 3 ruang pertama. Dengan filter: tampilkan semua yang cocok.
  const daftarTampil = filter.aktif ? hasil : hasil.slice(0, 3);

  const info = document.getElementById("infoHasilBeranda");
  const tombolReset = document.getElementById("btnResetFilter");
  if (tombolReset) tombolReset.hidden = !filter.aktif;
  if (info) {
    info.textContent = filter.aktif
      ? `${hasil.length} ruang ditemukan${filter.tanggal ? " untuk " + formatTanggalIndoCari(filter.tanggal) : ""}.`
      : "";
  }

  if (!daftarTampil.length) {
    wadah.innerHTML = `<p style="color:#6b7280;font-size:13px;">Tidak ada ruang yang cocok dengan pencarian${
      filter.kata ? ` "${esc(filter.kata)}"` : ""
    }.</p>`;
    return;
  }

  wadah.innerHTML = daftarTampil
    .map(({ ruang, info: st }) => {
      const tersedia = st.kode === "tersedia";
      const gambar = ruang.gambar || (ruang.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");

      const tombolKiri = tersedia
        ? `<button type="button" class="btn-reservasi-sekarang" onclick="bukaFormReservasi('${esc(ruang.id)}')">Reservasi Sekarang</button>`
        : `<button type="button" class="btn-reservasi-digunakan" disabled aria-disabled="true">${st.label}</button>`;

      // Saat tanggal dipilih, tampilkan jam mana yang sudah terisi
      const slotHtml = filter.tanggal
        ? `<div class="slot-kartu" aria-label="Jam yang sudah dipesan">${
            st.slotTerisi.length
              ? st.slotTerisi.map((s) => `<span class="slot-jam terisi" title="Sudah dipesan">${esc(s.replace(/ /g, ""))}</span>`).join("")
              : `<span class="slot-jam">Belum ada yang pesan</span>`
          }</div>`
        : "";

      return `
        <article class="kartu-ruang">
          <div class="bungkus-foto-ruang">
            <img
              src="${esc(gambar)}"
              alt="${esc(ruang.nama)}"
              onerror="this.onerror=null; this.src='kerja kelompok.jpg';"
            />
            <span class="badge-status-ruang ${tersedia ? "tersedia" : "digunakan"}">• ${st.label}</span>
          </div>
          <div class="isi-kartu-ruang">
            <h3 class="nama-ruang-kartu">${esc(ruang.nama)}</h3>
            <p class="lokasi-ruang-kartu">📍 ${esc(ruang.lokasi)}</p>
            <div class="meta-ruang-kartu">
              <span>👥 Kapasitas ${esc(ruang.kapasitas)} orang</span>
              <span>🕐 ${esc(ruang.jam || "08:00-17:00")}</span>
            </div>
            ${slotHtml}
            <div class="aksi-kartu-ruang">
              ${tombolKiri}
              <a href="daftar-ruang.html?ruang=${encodeURIComponent(ruang.nama)}" class="btn-detail-ruang">Detail</a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

/* ---------- modal reservasi ---------- */
function perbaruiInfoJam() {
  if (!ruangAktifModal) return;
  const tanggal = document.getElementById("tglReservasi")?.value || "";
  document.getElementById("infoJamReservasi").textContent = RuangJam.info(ruangAktifModal, tanggal);
}

function bukaFormReservasi(idRuang) {
  const daftar = ambilDataRuangBeranda();
  const ruang = daftar.find((r) => String(r.id) === String(idRuang));
  if (!ruang) return;

  const tersedia = String(ruang.status || "Tersedia").trim().toLowerCase() === "tersedia";
  if (!tersedia) return;

  ruangAktifModal = ruang;

  const foto = document.getElementById("fotoRuangModal");
  if (foto) {
    foto.src = ruang.gambar || (ruang.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");
    foto.alt = ruang.nama;
  }

  const setTeks = (id, teks) => {
    const el = document.getElementById(id);
    if (el) el.textContent = teks;
  };
  setTeks("statusRuangModal", "Tersedia");
  setTeks("judulRuangModal", ruang.nama);
  setTeks("lokasiRuangModal", ruang.lokasi || "Gedung A · Lantai 1");

  const fasilitas = Array.isArray(ruang.fasilitas) && ruang.fasilitas.length
    ? ruang.fasilitas
    : ["wifi", "ac", "proyektor"];

  const elFasilitas = document.getElementById("fasilitasRuangModal");
  if (elFasilitas) {
    elFasilitas.innerHTML = `
      <span>👥 ${esc(ruang.kapasitas || 10)} orang</span>
      ${fasilitas.map((item) => `<span>✓ ${esc(namaFasilitas(item))}</span>`).join("")}
    `;
  }

  // Ikuti tanggal yang sedang dicari, kalau ada
  const inputTgl = document.getElementById("tglReservasi");
  if (inputTgl) {
    inputTgl.min = hariIniISO();
    const tanggalCari = bacaFilterBeranda().tanggal;
    inputTgl.value = tanggalCari || inputTgl.value || hariIniISO();
  }

  perbaruiInfoJam();

  const overlay = document.getElementById("overlayReservasi");
  if (overlay) overlay.hidden = false;
}

function tutupFormReservasi() {
  const overlay = document.getElementById("overlayReservasi");
  if (overlay) overlay.hidden = true;
}

function tutupOverlayReservasi(event) {
  if (event.target && event.target.id === "overlayReservasi") {
    tutupFormReservasi();
  }
}

function simpanReservasiBaru(event) {
  event.preventDefault();
  if (!ruangAktifModal) return;

  const user = RuangAuth.userAktif();
  if (!user) {
    window.location.replace("login.html?next=beranda.html");
    return;
  }

  const tanggal = document.getElementById("tglReservasi")?.value || "";
  const mulai = document.getElementById("jamMulaiReservasi").value;
  const selesai = document.getElementById("jamSelesaiReservasi").value;
  const waktu = `${mulai} - ${selesai}`;
  const jumlahOrang = Number(document.getElementById("jmlOrangReservasi")?.value) || 1;
  const keperluan = document.getElementById("keperluanReservasi")?.value || "Belajar kelompok";

  const daftarReservasi = ambilReservasiBeranda();

  // Cek durasi, jam buka, dan bentrok sebelum dikirim
  const salah = RuangJam.cek(ruangAktifModal, tanggal, mulai, selesai);
  if (salah) return alert(salah);

  daftarReservasi.unshift({
    id: `RSV-${Date.now()}`,
    userId: user.email,
    peminjam: user.nama,
    rolePeminjam: "Mahasiswa",
    ruangId: ruangAktifModal.id,
    ruang: ruangAktifModal.nama,
    jumlahOrang,
    jumlahLabel: `${jumlahOrang} orang`,
    kapasitas: `${jumlahOrang} orang`,
    tanggal,
    waktu,
    keperluan,
    status: "Menunggu",
    kategori: "aktif",
    gambar: RuangFoto.ringkas(ruangAktifModal.gambar || "kerja kelompok.jpg")
  });

  localStorage.setItem(KEY_RESERVASI_BERANDA, JSON.stringify(daftarReservasi));
  tutupFormReservasi();
  renderRuangTersediaBeranda();
  alert(`Reservasi ${ruangAktifModal.nama} berhasil disimpan!`);
}

/* ---------- header & aksi lain ---------- */
function muatProfilHeaderBeranda() {
  const user = RuangAuth.userAktif();
  const nama = user ? user.nama : "";
  const elNama = document.getElementById("namaProfilBeranda");
  const elInisial = document.getElementById("inisialProfilBeranda");
  if (elNama) elNama.textContent = nama;
  if (elInisial) elInisial.textContent = RuangAuth.inisial(nama);
}

function bukaModeAdminBeranda() {
  window.location.href = "login-admin.html";
}

function tampilBantuanBeranda() {
  alert("Butuh bantuan?\nSilakan hubungi pengelola ruang belajar kampus.");
}

function tampilNotifBeranda() {
  alert("Belum ada notifikasi baru.");
}

document.addEventListener("DOMContentLoaded", function () {
  muatProfilHeaderBeranda();
  renderRuangTersediaBeranda();
});
