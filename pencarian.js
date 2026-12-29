/* ==========================================================
   RuangKu — pencarian.js
   Logika pencarian ruang berdasarkan nama, tanggal, dan status.
   Dipakai oleh beranda.html dan halaman pencarian.html.
   ========================================================== */

const NAMA_BULAN_CARI = {
  januari: 1, january: 1, jan: 1,
  februari: 2, february: 2, feb: 2,
  maret: 3, march: 3, mar: 3,
  april: 4, apr: 4,
  mei: 5, may: 5,
  juni: 6, june: 6, jun: 6,
  juli: 7, july: 7, jul: 7,
  agustus: 8, august: 8, agu: 8, agt: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  oktober: 10, october: 10, okt: 10, oct: 10,
  november: 11, nov: 11,
  desember: 12, december: 12, des: 12, dec: 12
};

function susunTanggalISO(tahun, bulan, hari) {
  const d = new Date(tahun, bulan - 1, hari);
  if (d.getFullYear() !== tahun || d.getMonth() !== bulan - 1 || d.getDate() !== hari) return null;
  return `${tahun}-${String(bulan).padStart(2, "0")}-${String(hari).padStart(2, "0")}`;
}

/**
 * Mengubah berbagai format tanggal menjadi "YYYY-MM-DD".
 * Mendukung: 2026-12-12, 12/12/2026, 12-12-2026, "12 Desember 2026", "26 Sep 2025".
 * Mengembalikan null kalau teks bukan tanggal.
 */
function normalisasiTanggal(teks) {
  const t = String(teks || "").trim();
  if (!t) return null;

  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return susunTanggalISO(+m[1], +m[2], +m[3]);

  m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return susunTanggalISO(+m[3], +m[2], +m[1]);

  m = t.match(/^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/);
  if (m) {
    const bulan = NAMA_BULAN_CARI[m[2].toLowerCase()];
    if (bulan) return susunTanggalISO(+m[3], bulan, +m[1]);
  }
  return null;
}

function formatTanggalIndoCari(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(y, m - 1, d)
  );
}

function reservasiMasihAktif(r) {
  if (!r) return false;
  if (r.kategori === "riwayat") return false;
  return !/tolak|batal/i.test(String(r.status || ""));
}

/** Jam yang sudah dipesan untuk satu ruang pada satu tanggal (urut jam). */
function ambilSlotTerisi(namaRuang, tanggalISO) {
  return RuangJam.terisi(namaRuang, tanggalISO);
}

/** Penuh = jam yang sudah dipesan menutup seluruh jam buka ruang. */
function ruangPenuh(ruang, slotTerisi) {
  const buka = RuangJam.rentang(ruang.jam || "08:00-17:00");
  if (!buka) return false;
  let sampai = buka[0];
  slotTerisi.map(RuangJam.rentang).forEach((r) => {
    if (r && r[0] <= sampai) sampai = Math.max(sampai, r[1]);
  });
  return sampai >= buka[1];
}

/**
 * Status sebuah ruang. Kalau tanggal diberikan, status ikut mempertimbangkan reservasi di tanggal itu:
 *  - admin menandai "Digunakan"  -> digunakan
 *  - seluruh jam buka di tanggal itu terisi -> penuh
 *  - selain itu -> tersedia
 */
function statusEfektifRuang(ruang, tanggalISO, daftarReservasi) {
  const statusDasar = String(ruang.status || "Tersedia").trim().toLowerCase();
  const slotTerisi = ambilSlotTerisi(ruang.nama, tanggalISO);

  if (statusDasar !== "tersedia") return { kode: "digunakan", label: "Digunakan", slotTerisi };
  if (tanggalISO && ruangPenuh(ruang, slotTerisi)) {
    return { kode: "penuh", label: "Penuh", slotTerisi };
  }
  return { kode: "tersedia", label: "Tersedia", slotTerisi };
}

/**
 * Menyaring ruang.
 * filter = { kata: "teks bebas", tanggal: "YYYY-MM-DD" | "", status: "semua" | "tersedia" | "digunakan" }
 * Hasil: [{ ruang, info }]
 */
function saringRuang(semuaRuang, daftarReservasi, filter) {
  const kata = String((filter && filter.kata) || "").trim().toLowerCase();
  const tanggal = (filter && filter.tanggal) || "";
  const status = (filter && filter.status) || "semua";

  return (semuaRuang || [])
    .map((ruang) => ({ ruang, info: statusEfektifRuang(ruang, tanggal, daftarReservasi) }))
    .filter(({ ruang, info }) => {
      if (status === "tersedia" && info.kode !== "tersedia") return false;
      if (status === "digunakan" && info.kode === "tersedia") return false;
      if (!kata) return true;
      return (
        String(ruang.nama || "").toLowerCase().includes(kata) ||
        String(ruang.lokasi || "").toLowerCase().includes(kata) ||
        info.label.toLowerCase().includes(kata)
      );
    });
}

/* ----------------------------------------------------------
   Halaman pencarian.html (berdiri sendiri)
   ---------------------------------------------------------- */
function bacaJsonCari(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function escCari(teks) {
  return String(teks == null ? "" : teks).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function jalankanPencarian() {
  const wadah = document.getElementById("daftarHasilCari");
  const info = document.getElementById("infoHasilCari");
  if (!wadah) return;

  const mentah = (document.getElementById("inputCariPencarian")?.value || "").trim();
  const tanggal = normalisasiTanggal(mentah) || "";
  const hasil = saringRuang(bacaJsonCari("ruangkuDataRuang"), bacaJsonCari("ruangkuReservasi"), {
    kata: tanggal ? "" : mentah,
    tanggal,
    status: "semua"
  });

  info.textContent = !mentah
    ? `Menampilkan semua ruang (${hasil.length}).`
    : `${hasil.length} ruang ditemukan${tanggal ? " untuk " + formatTanggalIndoCari(tanggal) : ""}.`;

  wadah.innerHTML = hasil
    .map(
      ({ ruang, info: st }) => `
      <div class="kartu-hasil">
        <div>
          <strong>${escCari(ruang.nama)}</strong>
          <small>${escCari(ruang.lokasi || "")}${
            tanggal && st.slotTerisi.length ? " · Terisi: " + escCari(st.slotTerisi.join(", ")) : ""
          }</small>
        </div>
        <span class="tag-hasil">${st.label}</span>
      </div>`
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", function () {
  if (document.getElementById("daftarHasilCari")) jalankanPencarian();
});
