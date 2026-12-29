const KUNCI_RUANG_TERSEDIA = "ruangkuDataRuang";
const KUNCI_SIMPAN_RESERVASI = "ruangkuReservasi";

const DAFTAR_RUANG_BAWAAN = [
  {
    id: "R-A1",
    nama: "Ruang A1",
    lokasi: "Gedung A · Lantai 1",
    kapasitas: 10,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["WiFi", "AC", "Proyektor"],
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-A2",
    nama: "Ruang A2",
    lokasi: "Gedung A · Lantai 1",
    kapasitas: 8,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["WiFi", "AC"],
    gambar: "luas.jpg"
  },
  {
    id: "R-B1",
    nama: "Ruang B1",
    lokasi: "Gedung B · Lantai 2",
    kapasitas: 12,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["WiFi", "AC", "Proyektor"],
    gambar: "kerja kelompok.jpg"
  }
];

let ruangYangDipilih = null;

function bacaRuangTersedia() {
  try {
    const raw = localStorage.getItem(KUNCI_RUANG_TERSEDIA);
    if (!raw) {
      localStorage.setItem(KUNCI_RUANG_TERSEDIA, JSON.stringify(DAFTAR_RUANG_BAWAAN));
      return [...DAFTAR_RUANG_BAWAAN];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : [...DAFTAR_RUANG_BAWAAN];
  } catch (e) {
    return [...DAFTAR_RUANG_BAWAAN];
  }
}

function renderKartuRuangTersedia() {
  const grid = document.getElementById("gridRuangTersedia");
  if (!grid) return;

  const daftarRuang = bacaRuangTersedia();

  grid.innerHTML = daftarRuang
    .map((ruang) => {
      const gambar = ruang.gambar || (ruang.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");
      const statusTeks = ruang.status || "Tersedia";

      return `
        <article class="kartu-ruang-tersedia">
          <div class="bungkus-foto-tersedia">
            <img
              src="${gambar}"
              alt="${ruang.nama}"
              onerror="this.onerror=null; this.src='kerja kelompok.jpg';"
            />
            <span class="lencana-tersedia">• ${statusTeks}</span>
          </div>
          <div class="isi-kartu-tersedia">
            <h2 class="nama-ruang-tersedia">${ruang.nama}</h2>
            <p class="lokasi-ruang-tersedia">📍 ${ruang.lokasi}</p>
            <div class="info-singkat-tersedia">
              <span>👥 Kapasitas ${ruang.kapasitas} orang</span>
              <span>🕐 ${ruang.jam || "08:00-17:00"}</span>
            </div>
            <div class="aksi-kartu-tersedia">
              <button
                type="button"
                class="tombol-reservasi-sekarang"
                onclick="bukaFormReservasiRuang('${ruang.id}')"
              >
                Reservasi Sekarang
              </button>
              <a
                href="daftar-ruang.html?ruang=${encodeURIComponent(ruang.nama)}"
                class="tombol-detail-tersedia"
              >
                Detail
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function bukaFormReservasiRuang(idRuang) {
  const daftar = bacaRuangTersedia();
  const ruang = daftar.find((r) => String(r.id) === String(idRuang)) || daftar[0];
  if (!ruang) return;

  ruangYangDipilih = ruang;

  const foto = document.getElementById("fotoRuangDipilih");
  if (foto) {
    foto.src = ruang.gambar || (ruang.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");
    foto.alt = ruang.nama;
  }

  const statusEl = document.getElementById("statusRuangDipilih");
  if (statusEl) statusEl.textContent = ruang.status || "Tersedia";

  const judulEl = document.getElementById("judulRuangDipilih");
  if (judulEl) judulEl.textContent = ruang.nama;

  const lokasiEl = document.getElementById("lokasiRuangDipilih");
  if (lokasiEl) lokasiEl.textContent = ruang.lokasi || "Gedung A · Lantai 1";

  const fasilitasList = Array.isArray(ruang.fasilitas) && ruang.fasilitas.length
    ? ruang.fasilitas
    : ["WiFi", "AC", "Proyektor"];

  const fasilitasEl = document.getElementById("deretFasilitasRuang");
  if (fasilitasEl) {
    fasilitasEl.innerHTML = `
      <span class="item-fasilitas">👥 ${ruang.kapasitas || 10} orang</span>
      ${fasilitasList.map((f) => `<span class="item-fasilitas">✓ ${f}</span>`).join("")}
    `;
  }

  const inputTanggal = document.getElementById("inputTanggalReservasi");
  if (inputTanggal && !inputTanggal.value) {
    inputTanggal.value = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD hari ini
  }
  const perbaruiInfo = () => {
    document.getElementById("infoJamReservasi").textContent = RuangJam.info(ruang, inputTanggal.value);
  };
  inputTanggal.onchange = perbaruiInfo;
  perbaruiInfo();

  const inputJumlah = document.getElementById("inputJumlahOrang");
  if (inputJumlah) {
    inputJumlah.max = String(ruang.kapasitas || 100);
    if (Number(inputJumlah.value) > Number(ruang.kapasitas || 100)) {
      inputJumlah.value = "1";
    }
  }

  const overlay = document.getElementById("overlayFormReservasi");
  if (overlay) overlay.hidden = false;
}

function tutupFormReservasi() {
  const overlay = document.getElementById("overlayFormReservasi");
  if (overlay) overlay.hidden = true;
}

function tutupSaatKlikLuar(event) {
  if (event.target && event.target.id === "overlayFormReservasi") {
    tutupFormReservasi();
  }
}

function konfirmasiReservasiRuang(event) {
  event.preventDefault();
  if (!ruangYangDipilih) return;

  const tanggal = document.getElementById("inputTanggalReservasi")?.value || "";
  const mulai = document.getElementById("inputMulaiReservasi").value;
  const selesai = document.getElementById("inputSelesaiReservasi").value;
  const waktu = `${mulai} - ${selesai}`;
  const jumlahOrang = Number(document.getElementById("inputJumlahOrang")?.value) || 1;
  const keperluan = document.getElementById("inputKeperluanReservasi")?.value || "Belajar kelompok";
  const user = RuangAuth.userAktif();
  if (!user) {
    window.location.replace("login.html?next=ruang-reservasi.html");
    return;
  }

  const salah = RuangJam.cek(ruangYangDipilih, tanggal, mulai, selesai);
  if (salah) return alert(salah);

  let daftarReservasi = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KUNCI_SIMPAN_RESERVASI) || "[]");
    daftarReservasi = Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    daftarReservasi = [];
  }

  daftarReservasi.unshift({
    id: `RSV-${Date.now()}`,
    userId: user.email,
    peminjam: user.nama,
    rolePeminjam: "Mahasiswa",
    ruang: ruangYangDipilih.nama,
    jumlahOrang,
    jumlahLabel: `${jumlahOrang} orang`,
    kapasitas: `${jumlahOrang} orang`,
    tanggal,
    waktu,
    keperluan,
    status: "Diajukan",
    kategori: "aktif",
    gambar: RuangFoto.ringkas(ruangYangDipilih.gambar || "kerja kelompok.jpg")
  });

  localStorage.setItem(KUNCI_SIMPAN_RESERVASI, JSON.stringify(daftarReservasi));
  tutupFormReservasi();
  alert(`Reservasi ${ruangYangDipilih.nama} berhasil dikonfirmasi!`);
}

document.addEventListener("DOMContentLoaded", renderKartuRuangTersedia);