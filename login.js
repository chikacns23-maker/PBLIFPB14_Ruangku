/* RuangKu — login.js: dipakai login.html (pengguna) dan login-admin.html (admin) */
(function () {
  "use strict";

  var mode = document.body.dataset.mode;
  var pesan = document.getElementById("pesanAuth");

  function tampilPesan(teks, sukses) {
    pesan.textContent = teks;
    pesan.classList.add("tampil");
    pesan.classList.toggle("sukses", !!sukses);
  }
  function hapusPesan() {
    pesan.textContent = "";
    pesan.classList.remove("tampil", "sukses");
  }
  function sibuk(form, ya) {
    var tombol = form.querySelector(".tombol-utama");
    if (tombol) tombol.disabled = ya;
  }

  // Tombol Lihat/Sembunyikan password
  document.querySelectorAll(".tombol-lihat").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.dataset.target);
      var tampil = input.type === "password";
      input.type = tampil ? "text" : "password";
      btn.textContent = tampil ? "Sembunyikan" : "Lihat";
    });
  });

  // Isi kolom login dengan akun contoh
  document.querySelectorAll(".tombol-isi").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var admin = mode === "admin";
      document.getElementById(admin ? "adUser" : "inIdentitas").value = btn.dataset.user;
      document.getElementById(admin ? "adSandi" : "inSandi").value = btn.dataset.sandi;
      hapusPesan();
    });
  });

  /* ---------------- Login admin ---------------- */
  if (mode === "admin") {
    if (RuangAuth.adminAktif()) {
      window.location.replace("panel-admin.html");
      return;
    }

    document.getElementById("formAdmin").addEventListener("submit", function (e) {
      e.preventDefault();
      hapusPesan();
      var form = e.currentTarget;
      var user = document.getElementById("adUser").value;
      var sandi = document.getElementById("adSandi").value;

      if (!user.trim() || !sandi) {
        tampilPesan("Username dan password wajib diisi.");
        return;
      }

      sibuk(form, true);
      RuangAuth.loginAdmin(user, sandi).then(function (hasil) {
        if (!hasil.ok) {
          sibuk(form, false);
          tampilPesan(hasil.pesan);
          document.getElementById("adSandi").value = "";
          document.getElementById("adSandi").focus();
          return;
        }
        window.location.replace("panel-admin.html");
      });
    });
    return;
  }

  /* ---------------- Login pengguna ---------------- */
  var params = new URLSearchParams(window.location.search);
  var tujuan = RuangAuth.tujuanAman(params.get("next"), "beranda.html");

  if (RuangAuth.userAktif()) {
    window.location.replace(tujuan);
    return;
  }

  var tabMasuk = document.getElementById("tabMasuk");
  var tabDaftar = document.getElementById("tabDaftar");
  var formMasuk = document.getElementById("formMasuk");
  var formDaftar = document.getElementById("formDaftar");
  var judul = document.getElementById("judulAuth");
  var sub = document.getElementById("subAuth");

  function pilihTab(daftar) {
    hapusPesan();
    tabMasuk.classList.toggle("aktif", !daftar);
    tabDaftar.classList.toggle("aktif", daftar);
    tabMasuk.setAttribute("aria-selected", String(!daftar));
    tabDaftar.setAttribute("aria-selected", String(daftar));
    formMasuk.hidden = daftar;
    formDaftar.hidden = !daftar;
    judul.textContent = daftar ? "Buat akun RuangKu" : "Masuk ke RuangKu";
    sub.textContent = daftar
      ? "Data ini akan muncul di halaman Profil Saya."
      : "Gunakan email atau NIM yang kamu daftarkan.";
  }

  tabMasuk.addEventListener("click", function () { pilihTab(false); });
  tabDaftar.addEventListener("click", function () { pilihTab(true); });

  formMasuk.addEventListener("submit", function (e) {
    e.preventDefault();
    hapusPesan();
    var identitas = document.getElementById("inIdentitas").value;
    var sandi = document.getElementById("inSandi").value;

    if (!identitas.trim() || !sandi) {
      tampilPesan("Email/NIM dan password wajib diisi.");
      return;
    }

    sibuk(formMasuk, true);
    RuangAuth.loginUser(identitas, sandi).then(function (hasil) {
      if (!hasil.ok) {
        sibuk(formMasuk, false);
        tampilPesan(hasil.pesan);
        document.getElementById("inSandi").value = "";
        document.getElementById("inSandi").focus();
        return;
      }
      window.location.replace(tujuan);
    });
  });

  formDaftar.addEventListener("submit", function (e) {
    e.preventDefault();
    hapusPesan();

    var data = {
      nama: document.getElementById("dfNama").value,
      nim: document.getElementById("dfNim").value,
      prodi: document.getElementById("dfProdi").value,
      email: document.getElementById("dfEmail").value,
      password: document.getElementById("dfSandi").value
    };
    var ulang = document.getElementById("dfSandi2").value;

    if (!data.nama.trim() || !data.nim.trim() || !data.prodi.trim() || !data.email.trim()) {
      tampilPesan("Semua kolom wajib diisi.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) {
      tampilPesan("Format email belum benar.");
      return;
    }
    if (data.password.length < 6) {
      tampilPesan("Password minimal 6 karakter.");
      return;
    }
    if (data.password !== ulang) {
      tampilPesan("Ulangi password tidak sama dengan password.");
      return;
    }

    sibuk(formDaftar, true);
    RuangAuth.daftarUser(data).then(function (hasil) {
      sibuk(formDaftar, false);
      if (!hasil.ok) {
        tampilPesan(hasil.pesan);
        return;
      }
      // Setelah daftar, kembali ke halaman login dan masuk dulu secara manual
      formDaftar.reset();
      pilihTab(false);
      document.getElementById("inIdentitas").value = data.email.trim();
      document.getElementById("inSandi").value = "";
      document.getElementById("inSandi").focus();
      tampilPesan("Akun berhasil dibuat. Silakan masuk dengan email/NIM dan password kamu.", true);
    });
  });
})();
