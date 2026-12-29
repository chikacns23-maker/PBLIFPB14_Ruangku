const KUNCI_RUANG_PANEL = "ruangkuDataRuang";
const KUNCI_RESERVASI_PANEL = "ruangkuReservasi";

const DATA_RUANG_BAWAAN_PANEL = [
  {
    id: "R-A1",
    nama: "Ruang A1",
    lokasi: "Gedung A · Lantai 1",
    kapasitas: 10,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["wifi", "tv", "colokan"],
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-A2",
    nama: "Ruang A2",
    lokasi: "Gedung A · Lantai 2",
    kapasitas: 8,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["wifi", "colokan"],
    gambar: "luas.jpg"
  },
  {
    id: "R-B1",
    nama: "Ruang B1",
    lokasi: "Gedung B · Lantai 1",
    kapasitas: 12,
    jam: "08:00-17:00",
    status: "Digunakan",
    fasilitas: ["wifi", "tv", "colokan"],
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-B2",
    nama: "Ruang B2",
    lokasi: "Gedung B · Lantai 2",
    kapasitas: 6,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["wifi", "tv"],
    gambar: "luas.jpg"
  },
  {
    id: "R-C1",
    nama: "Ruang C1",
    lokasi: "Gedung C · Lantai 1",
    kapasitas: 16,
    jam: "08:00-17:00",
    status: "Tersedia",
    fasilitas: ["wifi", "tv", "colokan"],
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "R-D1",
    nama: "Ruang Diskusi",
    lokasi: "Perpustakaan · Lantai 2",
    kapasitas: 5,
    jam: "08:00-17:00",
    status: "Digunakan",
    fasilitas: ["wifi", "colokan"],
    gambar: "luas.jpg"
  }
];

const DATA_RESERVASI_BAWAAN_PANEL = [
  {
    id: "RSV-01",
    peminjam: "Anisa Putri",
    rolePeminjam: "Mahasiswa",
    ruang: "Ruang B1",
    jumlahLabel: "2 orang",
    tanggal: "26 September 2025",
    waktu: "13:00 - 15:00",
    status: "Diajukan",
    kategori: "aktif",
    gambar: "kerja kelompok.jpg"
  },
  {
    id: "RSV-02",
    peminjam: "Anisa Putri",
    rolePeminjam: "Mahasiswa",
    ruang: "Ruang A1",
    jumlahLabel: "3 orang",
    tanggal: "25 September 2025",
    waktu: "09:00 - 11:00",
    status: "Disetujui",
    kategori: "aktif",
    gambar: "kerja kelompok.jpg"
  }
];

function bacaRuangPanel() {
  try {
    const mentah = localStorage.getItem(KUNCI_RUANG_PANEL);
    if (!mentah) {
      localStorage.setItem(KUNCI_RUANG_PANEL, JSON.stringify(DATA_RUANG_BAWAAN_PANEL));
      return [...DATA_RUANG_BAWAAN_PANEL];
    }
    const data = JSON.parse(mentah);
    return Array.isArray(data) && data.length ? data : [...DATA_RUANG_BAWAAN_PANEL];
  } catch (e) {
    return [...DATA_RUANG_BAWAAN_PANEL];
  }
}

function tulisRuangPanel(data) {
  localStorage.setItem(KUNCI_RUANG_PANEL, JSON.stringify(data));
}

function bacaReservasiPanel() {
  try {
    const mentah = localStorage.getItem(KUNCI_RESERVASI_PANEL);
    if (!mentah) {
      localStorage.setItem(KUNCI_RESERVASI_PANEL, JSON.stringify(DATA_RESERVASI_BAWAAN_PANEL));
      return [...DATA_RESERVASI_BAWAAN_PANEL];
    }
    const data = JSON.parse(mentah);
    return Array.isArray(data) ? data : [...DATA_RESERVASI_BAWAAN_PANEL];
  } catch (e) {
    return [...DATA_RESERVASI_BAWAAN_PANEL];
  }
}

function tulisReservasiPanel(data) {
  localStorage.setItem(KUNCI_RESERVASI_PANEL, JSON.stringify(data));
}

function cocokCariPanel(baris) {
  const kata = (document.getElementById("inputCariPanelUtama")?.value || "").trim().toLowerCase();
  if (!kata) return true;

  const nama = String(baris.nama || baris.ruang || "").toLowerCase();
  const peminjam = String(baris.peminjam || "").toLowerCase();
  const tanggal = String(baris.tanggal || "").toLowerCase();
  const status = String(baris.status || "").toLowerCase();

  return (
    nama.includes(kata) ||
    peminjam.includes(kata) ||
    tanggal.includes(kata) ||
    status.includes(kata) ||
    labelStatusPanel(baris.status).toLowerCase().includes(kata)
  );
}

function hitungStatistikPanel(semuaRuang, semuaReservasi) {
  const totalRuang = semuaRuang.length;
  const tersedia = semuaRuang.filter(
    (r) => String(r.status || "Tersedia").toLowerCase() === "tersedia"
  ).length;
  const aktif = semuaReservasi.filter(
    (v) => v.kategori === "aktif" || (v.status !== "Batal" && v.status !== "Dibatalkan" && v.status !== "Ditolak")
  );

  const elTotal = document.getElementById("angkaTotalRuangPanel");
  const elTersedia = document.getElementById("angkaRuangTersediaPanel");
  const elAktif = document.getElementById("angkaReservasiAktifPanel");
  const elHariIni = document.getElementById("angkaHariIniPanel");
  const elLencana = document.getElementById("lencanaReservasiPanel");

  if (elTotal) elTotal.textContent = String(totalRuang);
  if (elTersedia) elTersedia.textContent = String(tersedia);
  if (elAktif) elAktif.textContent = String(aktif.length);
  if (elHariIni) elHariIni.textContent = String(aktif.length);
  if (elLencana) elLencana.textContent = String(aktif.length);
}

function kelasStatusPanel(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("setuju") || s.includes("aktif")) return "disetujui";
  if (s.includes("tolak") || s.includes("batal")) return "ditolak";
  return "diajukan";
}

function labelStatusPanel(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("setuju")) return "Disetujui";
  if (s.includes("tolak")) return "Ditolak";
  if (s.includes("batal")) return "Dibatalkan";
  return "Diajukan";
}

function gambarTabelReservasiPanel(daftar) {
  const tbody = document.getElementById("bodyTabelReservasiPanel");
  if (!tbody) return;

  if (!daftar.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="sel-kosong-panel">Tidak ada data reservasi yang cocok.</td></tr>`;
    return;
  }

  tbody.innerHTML = daftar
    .map((item) => {
      const namaUser = item.peminjam || localStorage.getItem("namaPengguna") || "Anisa Putri";
      const inisial =
        namaUser
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((bag) => bag[0]?.toUpperCase() || "")
          .join("") || "AP";

      const kelas = kelasStatusPanel(item.status);
      const label = labelStatusPanel(item.status);
      const bisaAksi = kelas === "diajukan";

      return `
        <tr>
          <td>
            <div class="sel-peminjam">
              <span class="avatar-peminjam">${escPanel(inisial)}</span>
              <div>
                <strong>${escPanel(namaUser)}</strong>
                <small>${item.rolePeminjam || "Mahasiswa"}</small>
              </div>
            </div>
          </td>
          <td>
            <span class="teks-utama-sel">${item.ruang || "Ruang A1"}</span>
            <span class="teks-redup-sel">${item.jumlahLabel || item.kapasitas || "3 orang"}</span>
          </td>
          <td>
            <span class="teks-utama-sel">${item.tanggal || "25 September 2025"}</span>
            <span class="teks-redup-sel">${item.waktu || "09:00 - 11:00"}</span>
          </td>
          <td>
            <span class="lencana-status-panel ${kelas}">${label}</span>
          </td>
          <td>
            ${
              bisaAksi
                ? `
                  <div class="grup-aksi-panel">
                    <button type="button" class="tombol-aksi-panel setuju" title="Setujui" onclick="perbaruiStatusReservasiPanel('${item.id}', 'Disetujui')">✓</button>
                    <button type="button" class="tombol-aksi-panel tolak" title="Tolak" onclick="perbaruiStatusReservasiPanel('${item.id}', 'Ditolak')">✕</button>
                  </div>
                `
                : `<span class="teks-redup-sel">—</span>`
            }
          </td>
        </tr>
      `;
    })
    .join("");
}

function escPanel(teks) {
  return String(teks == null ? "" : teks).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function gambarStatusRuangPanel(daftar) {
  const wadah = document.getElementById("daftarStatusRuangPanel");
  if (!wadah) return;

  if (!daftar.length) {
    wadah.innerHTML = `<div class="sel-kosong-panel">Tidak ada ruang yang cocok.</div>`;
    return;
  }

  wadah.innerHTML = daftar
    .map((ruang) => {
      const tersedia = String(ruang.status || "Tersedia").toLowerCase() === "tersedia";
      const imgSrc = ruang.gambar || (ruang.nama === "Ruang A2" ? "luas.jpg" : "kerja kelompok.jpg");

      return `
        <div class="baris-status-ruang">
          <div class="kiri-status-ruang">
            <img
              src="${imgSrc}"
              alt="${escPanel(ruang.nama)}"
              class="foto-status-ruang"
              onerror="this.onerror=null; this.src='kerja kelompok.jpg';"
            />
            <div>
              <strong>${escPanel(ruang.nama)}</strong>
              <small>${escPanel(ruang.lokasi || "Gedung Kampus")}</small>
            </div>
          </div>
          <div class="aksi-status-ruang">
          <button type="button" class="tombol-edit-ruang" onclick="bukaFormRuangPanel('${ruang.id}')">✎ Edit</button>
          <button type="button" class="tombol-hapus-ruang" title="Hapus ruang" onclick="hapusRuangPanel('${ruang.id}')">🗑 Hapus</button>
          <button
            type="button"
            class="tombol-status-ruang ${tersedia ? "" : "terpakai"}"
            title="Klik untuk ubah status ruang"
            onclick="gantiStatusRuangPanel('${ruang.id}')"
          >
            • ${tersedia ? "Tersedia" : "Digunakan"}
          </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function muatUlangPanelAdmin() {
  gambarTabelPengguna();
  const semuaRuang = bacaRuangPanel();
  const semuaReservasi = bacaReservasiPanel();

  hitungStatistikPanel(semuaRuang, semuaReservasi);

  const reservasiCocok = semuaReservasi.filter(cocokCariPanel);
  const ruangCocok = semuaRuang.filter(cocokCariPanel);

  gambarTabelReservasiPanel(reservasiCocok);
  gambarStatusRuangPanel(ruangCocok);
}

function gantiStatusRuangPanel(idRuang) {
  const diperbarui = bacaRuangPanel().map((r) => {
    if (String(r.id) !== String(idRuang)) return r;
    const sedangTersedia = String(r.status || "Tersedia").toLowerCase() === "tersedia";
    return {
      ...r,
      status: sedangTersedia ? "Digunakan" : "Tersedia"
    };
  });
  tulisRuangPanel(diperbarui);
  muatUlangPanelAdmin();
}

function perbaruiStatusReservasiPanel(idReservasi, statusBaru) {
  const diperbarui = bacaReservasiPanel().map((v) => {
    if (String(v.id) !== String(idReservasi)) return v;
    return {
      ...v,
      status: statusBaru
    };
  });
  tulisReservasiPanel(diperbarui);
  muatUlangPanelAdmin();
}

let idRuangDiedit = null; // null = sedang menambah ruang baru
let fotoRuangPanel = "kerja kelompok.jpg";
let sedangProsesFoto = false;

const elPanel = (id) => document.getElementById(id);

function aturPratinjauPanel(src) {
  fotoRuangPanel = src;
  elPanel("pratinjauFotoPanel").src = src;
}

function pesanFormPanel(teks) {
  elPanel("pesanFormPanel").textContent = teks;
}

function pilihFotoRuangPanel(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  pesanFormPanel("");
  sedangProsesFoto = true;
  RuangFoto.kompres(file, 900, 0.75)
    .then((data) => {
      elPanel("inputGambarRuangPanel").value = "";
      aturPratinjauPanel(data);
    })
    .catch((err) => {
      event.target.value = "";
      pesanFormPanel(err.message);
    })
    .finally(() => (sedangProsesFoto = false));
}

function pilihFotoBawaanPanel() {
  const pilihan = elPanel("inputGambarRuangPanel").value;
  if (!pilihan) return;
  elPanel("inputFileRuangPanel").value = "";
  aturPratinjauPanel(pilihan);
}

// Tanpa idRuang = tambah ruang baru, dengan idRuang = edit ruang itu
function bukaFormRuangPanel(idRuang) {
  const ruang = idRuang ? bacaRuangPanel().find((r) => String(r.id) === String(idRuang)) : null;
  idRuangDiedit = ruang ? ruang.id : null;

  elPanel("formTambahRuangPanel").reset();
  pesanFormPanel("");
  elPanel("judulModalPanel").textContent = ruang ? "Edit Ruang" : "Tambah Ruang Baru";
  elPanel("tombolHapusRuangPanel").hidden = !ruang;

  if (ruang) {
    elPanel("inputNamaRuangPanel").value = ruang.nama || "";
    elPanel("inputLokasiRuangPanel").value = ruang.lokasi || "";
    elPanel("inputKapasitasPanel").value = ruang.kapasitas || 10;
    elPanel("inputStatusRuangPanel").value = ruang.status || "Tersedia";
    elPanel("inputJamPanel").value = ruang.jam || "08:00-17:00";
    const punya = (ruang.fasilitas || []).map((f) => String(f).toLowerCase());
    document.querySelectorAll('input[name="fasilitas"]').forEach((c) => (c.checked = punya.includes(c.value)));
  }

  const foto = ruang?.gambar || "kerja kelompok.jpg";
  elPanel("inputGambarRuangPanel").value = /^data:/.test(foto) ? "" : foto;
  aturPratinjauPanel(foto);

  elPanel("modalTambahRuangPanel").hidden = false;
  elPanel("inputNamaRuangPanel").focus();
}

function tutupFormRuangPanel() {
  elPanel("modalTambahRuangPanel").hidden = true;
  idRuangDiedit = null;
}

// Tanpa argumen = hapus ruang yang sedang dibuka di form edit
function hapusRuangPanel(idRuang) {
  const id = idRuang || idRuangDiedit;
  const ruang = bacaRuangPanel().find((r) => String(r.id) === String(id));
  if (!ruang) return;

  const jumlahReservasi = bacaReservasiPanel().filter(
    (v) => String(v.ruang).toLowerCase() === String(ruang.nama).toLowerCase()
  ).length;
  const peringatan = jumlahReservasi
    ? `\n\nPerhatian: ${jumlahReservasi} reservasi pada ruang ini juga akan ikut terhapus.`
    : "";
  if (!confirm(`Hapus "${ruang.nama}"?${peringatan}\n\nTindakan ini tidak bisa dibatalkan.`)) return;

  const hasil = RuangAuth.hapusRuang(ruang.id);
  if (!hasil.ok) {
    const pesan = hasil.pesan || "Ruang gagal dihapus.";
    if (!elPanel("modalTambahRuangPanel").hidden) pesanFormPanel(pesan);
    else alert(pesan);
    return;
  }

  tutupFormRuangPanel();
  muatUlangPanelAdmin();
}

function simpanRuangPanelBaru(event) {
  event.preventDefault();
  if (sedangProsesFoto) return pesanFormPanel("Foto masih diproses, coba simpan lagi sebentar.");

  const nama = elPanel("inputNamaRuangPanel").value.trim();
  const lokasi = elPanel("inputLokasiRuangPanel").value.trim();
  if (!nama || !lokasi) return pesanFormPanel("Nama dan lokasi wajib diisi.");

  const daftar = bacaRuangPanel();
  // Reservasi dihubungkan lewat nama ruang, jadi nama harus unik
  const kembar = daftar.some(
    (r) => String(r.id) !== String(idRuangDiedit) && String(r.nama).toLowerCase() === nama.toLowerCase()
  );
  if (kembar) return pesanFormPanel("Nama ruang itu sudah dipakai.");

  const data = {
    nama,
    lokasi,
    kapasitas: Number(elPanel("inputKapasitasPanel").value) || 10,
    status: elPanel("inputStatusRuangPanel").value || "Tersedia",
    jam: elPanel("inputJamPanel").value.trim() || "08:00-17:00",
    fasilitas: Array.from(document.querySelectorAll('input[name="fasilitas"]:checked')).map((c) => c.value),
    gambar: fotoRuangPanel
  };

  const lama = daftar.find((r) => String(r.id) === String(idRuangDiedit));
  const namaLama = lama ? String(lama.nama) : "";
  const baru = lama
    ? daftar.map((r) => (r === lama ? { ...r, ...data } : r))
    : [...daftar, { id: `R-${Date.now()}`, ...data }];

  try {
    tulisRuangPanel(baru);
  } catch (e) {
    return pesanFormPanel(e.message || "Data ruang gagal disimpan.");
  }

  // Kalau nama ruang diganti, reservasi lama ikut diperbarui
  if (lama && namaLama !== nama) {
    tulisReservasiPanel(
      bacaReservasiPanel().map((v) =>
        String(v.ruang).toLowerCase() === namaLama.toLowerCase() ? { ...v, ruang: nama } : v
      )
    );
  }

  tutupFormRuangPanel();
  muatUlangPanelAdmin();
}

// Mematikan Mode Admin = mengakhiri sesi admin lalu kembali ke beranda
function tutupPanelAdmin() {
  RuangAuth.keluarAdmin("beranda.html");
}

function tampilBantuanPanel() {
  alert("Butuh bantuan?\nSilakan hubungi pengelola ruang belajar kampus.");
}

function tampilNotifPanel() {
  alert("Belum ada notifikasi baru.");
}

function muatProfilPanel() {
  const admin = RuangAuth.adminAktif();
  const nama = admin ? admin.nama : "Administrator";
  const inisial = RuangAuth.inisial(nama);

  const elNama = document.getElementById("namaPenggunaPanel");
  const elInisial = document.getElementById("inisialPenggunaPanel");
  if (elNama) elNama.textContent = nama;
  if (elInisial) elInisial.textContent = inisial;
}

/* ---------- data pengguna ---------- */
let daftarPengguna = [];

function muatPengguna() {
  return fetch("api/pengguna.php", { cache: "no-store" })
    .then((r) => r.json())
    .then((hasil) => {
      if (!hasil.ok) throw new Error(hasil.pesan);
      daftarPengguna = hasil.pengguna;
      elPanel("angkaTotalPenggunaPanel").textContent = String(daftarPengguna.length);
      gambarTabelPengguna();
    })
    .catch((err) => {
      elPanel("angkaTotalPenggunaPanel").textContent = "-";
      elPanel("bodyTabelPengguna").innerHTML =
        `<tr><td colspan="4" class="sel-kosong-panel">Data pengguna gagal dimuat. ${escPanel(err.message)}</td></tr>`;
    });
}

function gambarTabelPengguna() {
  const kata = elPanel("inputCariPanelUtama").value.trim().toLowerCase();
  const cocok = daftarPengguna.filter((p) =>
    [p.nim, p.nama, p.email, p.prodi].join(" ").toLowerCase().includes(kata)
  );
  elPanel("bodyTabelPengguna").innerHTML = cocok.length
    ? cocok
        .map((p) => `<tr>${[p.nim, p.nama, p.email, p.prodi].map((v) => `<td>${escPanel(v)}</td>`).join("")}</tr>`)
        .join("")
    : `<tr><td colspan="4" class="sel-kosong-panel">Tidak ada pengguna yang cocok.</td></tr>`;
}

function bukaFormPengguna() {
  elPanel("formPengguna").reset();
  elPanel("pesanFormPengguna").textContent = "";
  elPanel("modalPengguna").hidden = false;
  elPanel("penggunaNim").focus();
}

function tutupFormPengguna() {
  elPanel("modalPengguna").hidden = true;
}

function simpanPengguna(event) {
  event.preventDefault();
  const tombol = event.target.querySelector('[type="submit"]');
  const data = {
    nim: elPanel("penggunaNim").value,
    nama: elPanel("penggunaNama").value,
    email: elPanel("penggunaEmail").value,
    prodi: elPanel("penggunaProdi").value,
    password: elPanel("penggunaSandi").value
  };
  tombol.disabled = true;
  fetch("api/pengguna.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })
    .then((r) => r.json())
    .then((hasil) => {
      if (!hasil.ok) throw new Error(hasil.pesan);
      tutupFormPengguna();
      return muatPengguna();
    })
    .catch((err) => (elPanel("pesanFormPengguna").textContent = err.message))
    .finally(() => (tombol.disabled = false));
}

// Alamat #pengguna menampilkan Data Pengguna, selain itu dashboard
function pilihTampilanPanel() {
  const pengguna = location.hash === "#pengguna";
  elPanel("tampilanDashboard").hidden = pengguna;
  elPanel("tampilanPengguna").hidden = !pengguna;
}

window.addEventListener("hashchange", pilihTampilanPanel);

document.addEventListener("DOMContentLoaded", function () {
  pilihTampilanPanel();
  muatPengguna();
  muatProfilPanel();
  muatUlangPanelAdmin();
});