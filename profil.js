const KEY_DATA_RESERVASI = "ruangkuReservasi";
const KEY_PROFIL_USER = "ruangkuProfilUser";

const PROFIL_DEFAULT = {
  nama: "Anisa Putri",
  nim: "2201040021",
  email: "anisa.putri@kampus.ac.id",
  prodi: "Sistem Informasi",
  foto: ""
};

// Profil diambil dari akun yang sedang login (lihat auth.js)
function ambilProfil() {
  const user = RuangAuth.userAktif();
  if (!user) return { nama: "", nim: "", email: "", prodi: "", foto: "" };
  return {
    nama: user.nama || "",
    nim: user.nim || "",
    email: user.email || "",
    prodi: user.prodi || "",
    foto: user.foto || ""
  };
}

function buatInisial(nama) {
  return (
    (nama || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((kata) => kata[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

function renderAvatar(profil) {
  const inisial = buatInisial(profil.nama);
  const tombolHapus = document.getElementById("btnHapusFoto");
  if (tombolHapus) tombolHapus.hidden = !profil.foto;
  const avatarKartu = document.getElementById("avatarProfil");
  const avatarTop = document.getElementById("inisialTopbar");

  if (profil.foto) {
    if (avatarKartu) avatarKartu.innerHTML = `<img src="${profil.foto}" alt="Foto ${profil.nama}" />`;
    if (avatarTop) avatarTop.innerHTML = `<img src="${profil.foto}" alt="Foto ${profil.nama}" />`;
  } else {
    if (avatarKartu) avatarKartu.textContent = inisial;
    if (avatarTop) avatarTop.textContent = inisial;
  }
}

function muatProfil() {
  const profil = ambilProfil();

  document.getElementById("namaKartu").textContent = profil.nama;
  document.getElementById("emailKartu").textContent = profil.email;
  document.getElementById("namaTopbar").textContent = profil.nama;

  document.getElementById("inputNamaLengkap").value = profil.nama;
  document.getElementById("inputNim").value = profil.nim;
  document.getElementById("inputEmail").value = profil.email;
  document.getElementById("inputProdi").value = profil.prodi;

  renderAvatar(profil);
}

function tampilPesanProfil(teks, galat) {
  const pesanEl = document.getElementById("pesanSimpan");
  if (!pesanEl) return;
  pesanEl.textContent = teks;
  pesanEl.style.color = galat ? "#dc2626" : "";
  setTimeout(() => {
    pesanEl.textContent = "";
    pesanEl.style.color = "";
  }, 3500);
}

function simpanProfil(event) {
  event.preventDefault();

  const user = RuangAuth.userAktif();
  if (!user) return;

  const nama = document.getElementById("inputNamaLengkap").value.trim();
  const nim = document.getElementById("inputNim").value.trim();
  const prodi = document.getElementById("inputProdi").value.trim();

  if (!nama || !nim || !prodi) {
    tampilPesanProfil("Nama, NIM, dan program studi wajib diisi.", true);
    return;
  }

  // NIM harus unik antar akun
  let kembar = false;
  try {
    kembar = JSON.parse(localStorage.getItem("ruangkuUsers") || "[]").some(
      (u) => u.email !== user.email && String(u.nim).toLowerCase() === nim.toLowerCase()
    );
  } catch (e) {}
  if (kembar) {
    tampilPesanProfil("NIM itu sudah dipakai akun lain.", true);
    return;
  }

  // Email tidak diubah: dipakai sebagai identitas login
  try {
    RuangAuth.simpanUser({ ...user, nama, nim, prodi });
  } catch (err) {
    tampilPesanProfil(err.message, true);
    return;
  }

  muatProfil();
  tampilPesanProfil("✓ Perubahan profil tersimpan", false);
}

function simpanFoto(foto, pesan) {
  const user = RuangAuth.userAktif();
  if (!user) return;
  try {
    RuangAuth.simpanUser({ ...user, foto });
    renderAvatar(ambilProfil());
    tampilPesanProfil(pesan, false);
  } catch (err) {
    tampilPesanProfil(err.message || "Foto gagal disimpan.", true);
  }
}

function gantiFotoProfil(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  RuangFoto.kompres(file, 320, 0.85)
    .then((foto) => simpanFoto(foto, "✓ Foto profil tersimpan"))
    .catch((err) => tampilPesanProfil(err.message, true));
  event.target.value = ""; // supaya file yang sama bisa dipilih lagi
}

function hapusFotoProfil() {
  if (confirm("Hapus foto profil?")) simpanFoto("", "✓ Foto profil dihapus");
}

function updateBadgeReservasi() {
  try {
    const badge = document.getElementById("badgeReservasi");
    if (!badge) return;
    const user = RuangAuth.userAktif();
    const raw = localStorage.getItem(KEY_DATA_RESERVASI);
    const list = raw ? JSON.parse(raw) : [];
    const aktif = (Array.isArray(list) ? list : []).filter(
      (item) => RuangAuth.milikUser(item, user) && item.kategori === "aktif"
    );
    badge.textContent = String(aktif.length);
  } catch (e) {
    // abaikan error storage
  }
}

function cekCariEnter(event) {
  if (event.key === "Enter") {
    window.location.href = "daftar-ruang.html";
  }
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

document.addEventListener("DOMContentLoaded", function () {
  muatProfil();
  updateBadgeReservasi();
});