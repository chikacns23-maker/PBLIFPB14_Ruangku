/* ==========================================================
   RuangKu — auth.js (versi PHP + MySQL)
   Semua data (akun, sesi, ruang, reservasi) sekarang disimpan di
   server lewat folder api/. localStorage hanya dipakai sebagai
   salinan sementara supaya script halaman lain tetap bisa membaca
   data seperti biasa. Setiap kali halaman menulis data ruang atau
   reservasi, perubahan itu otomatis dikirim ke server.
   ========================================================== */
(function () {
  "use strict";

  var API = "api/";
  var KEY_RUANG = "ruangkuDataRuang";
  var KEY_RESERVASI = "ruangkuReservasi";
  var KEY_NAMA = "namaPengguna"; // dipakai header di banyak halaman

  var asliSetItem = Storage.prototype.setItem;
  var state = { user: null, admin: null, ruang: [], reservasi: [] };

  /* ---------- komunikasi dengan server ---------- */
  // Sinkron (menunggu jawaban) supaya script halaman lama tetap berjalan berurutan
  function mintaSinkron(metode, url, body) {
    var x = new XMLHttpRequest();
    try {
      x.open(metode, API + url, false);
      x.setRequestHeader("Content-Type", "application/json");
      x.send(body ? JSON.stringify(body) : null);
    } catch (e) {
      return { ok: false, pesan: "Server tidak bisa dihubungi." };
    }
    return bacaJawaban(x.responseText);
  }

  function mintaAsync(url, body) {
    return fetch(API + url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    })
      .then(function (r) { return r.text(); })
      .then(bacaJawaban)
      .catch(function () {
        return { ok: false, pesan: "Server tidak bisa dihubungi." };
      });
  }

  function bacaJawaban(teks) {
    try {
      var data = JSON.parse(teks);
      if (data && typeof data === "object") return data;
    } catch (e) {}
    return { ok: false, pesan: "Jawaban server tidak valid. Cek PHP dan pengaturan database (api/config.php)." };
  }

  function tulisCache(key, nilai) {
    try {
      asliSetItem.call(localStorage, key, typeof nilai === "string" ? nilai : JSON.stringify(nilai));
    } catch (e) {}
  }

  /* ---------- muat data dari server ---------- */
  function muatData() {
    var hasil = mintaSinkron("GET", "data.php");
    if (!hasil.ok) {
      console.error("RuangKu:", hasil.pesan);
      if (!muatData.sudahPeringatan) {
        muatData.sudahPeringatan = true;
        setTimeout(function () { alert(hasil.pesan); }, 0);
      }
    }
    state.user = hasil.user || null;
    state.admin = hasil.admin || null;
    state.ruang = Array.isArray(hasil.ruang) ? hasil.ruang : [];
    state.reservasi = Array.isArray(hasil.reservasi) ? hasil.reservasi : [];

    tulisCache(KEY_RUANG, state.ruang);
    tulisCache(KEY_RESERVASI, state.reservasi);
    if (state.user) tulisCache(KEY_NAMA, state.user.nama);
    else localStorage.removeItem(KEY_NAMA);
  }

  /* ---------- kirim perubahan halaman ke server ---------- */
  function petakanStatus(s) {
    s = String(s || "").toLowerCase();
    if (/batal/.test(s)) return "Dibatalkan";
    if (/tolak/.test(s)) return "Ditolak";
    if (/setuj|aktif/.test(s)) return "Disetujui";
    return "Menunggu";
  }

  function angka(nilai) {
    var n = parseInt(String(nilai == null ? "" : nilai), 10);
    return isNaN(n) ? 0 : n;
  }

  function petaId(daftar) {
    var peta = {};
    daftar.forEach(function (x) { if (x && x.id != null) peta[String(x.id)] = x; });
    return peta;
  }

  function opsReservasi(baru) {
    var lama = petaId(state.reservasi);
    var ops = [];
    baru.forEach(function (item) {
      if (!item) return;
      var dulu = lama[String(item.id)];
      if (!dulu) {
        ops.push(["reservasi.php?aksi=buat", {
          ruangId: item.ruangId || "",
          ruang: item.ruang || "",
          tanggal: item.tanggal || "",
          waktu: item.waktu || "",
          jumlahOrang: angka(item.jumlahOrang) || angka(item.jumlahLabel) || angka(item.kapasitas) || 1,
          keperluan: item.keperluan || ""
        }]);
        return;
      }
      if (petakanStatus(item.status) === petakanStatus(dulu.status)) return;
      var statusBaru = petakanStatus(item.status);
      if (statusBaru === "Dibatalkan" && dulu.milik) {
        ops.push(["reservasi.php?aksi=batal", { id: dulu.id }]);
      } else if (state.admin) {
        ops.push(["reservasi.php?aksi=status", { id: dulu.id, status: statusBaru }]);
      }
    });
    return ops;
  }

  function ringkasRuang(r) {
    return JSON.stringify([r.nama, r.lokasi, Number(r.kapasitas), r.jam, r.status, (r.fasilitas || []).join(","), r.gambar]);
  }

  function opsRuang(baru) {
    if (!state.admin) return []; // hanya admin yang boleh mengubah data ruang
    var lama = petaId(state.ruang);
    var ops = [];
    baru.forEach(function (r) {
      if (!r) return;
      var dulu = lama[String(r.id)];
      if (dulu && ringkasRuang(dulu) === ringkasRuang(r)) return;
      ops.push(["ruang.php?aksi=simpan", {
        id: r.id, nama: r.nama, lokasi: r.lokasi, kapasitas: r.kapasitas, jam: r.jam,
        status: r.status, fasilitas: r.fasilitas || [], gambar: r.gambar
      }]);
    });
    return ops;
  }

  function sinkronkan(key, nilai) {
    var baru;
    try { baru = JSON.parse(nilai); } catch (e) { baru = null; }
    if (!Array.isArray(baru)) return;

    var ops = key === KEY_RESERVASI ? opsReservasi(baru) : opsRuang(baru);
    for (var i = 0; i < ops.length; i++) {
      var hasil = mintaSinkron("POST", ops[i][0], ops[i][1]);
      if (!hasil.ok) {
        muatData();
        alert(hasil.pesan || "Gagal menyimpan ke server.");
        // Hentikan script halaman supaya tidak menampilkan pesan "berhasil"
        throw new Error(hasil.pesan || "Gagal menyimpan ke server.");
      }
    }
    muatData();
  }

  Storage.prototype.setItem = function (key, nilai) {
    if (this === window.localStorage && (key === KEY_RUANG || key === KEY_RESERVASI)) {
      return sinkronkan(key, String(nilai));
    }
    return asliSetItem.apply(this, arguments);
  };

  /* ---------- akun ---------- */
  function pastikanAkunAwal() {
    return Promise.resolve(); // akun contoh sudah ada di database (ruangku.sql)
  }

  function daftarUser(data) {
    return mintaAsync("auth.php?aksi=daftar", data);
  }

  function loginUser(identitas, password) {
    return mintaAsync("auth.php?aksi=login", { identitas: identitas, password: password }).then(function (h) {
      if (h.ok) muatData();
      return h;
    });
  }

  function loginAdmin(username, password) {
    return mintaAsync("auth.php?aksi=login_admin", { username: username, password: password }).then(function (h) {
      if (h.ok) muatData();
      return h;
    });
  }

  function userAktif() {
    return state.user;
  }

  function adminAktif() {
    return state.admin;
  }

  // Menyimpan perubahan profil (nama, NIM, prodi, foto). Melempar Error kalau ditolak server.
  function simpanUser(userBaru) {
    var hasil = mintaSinkron("POST", "profil.php", {
      nama: userBaru.nama, nim: userBaru.nim, prodi: userBaru.prodi, foto: userBaru.foto || ""
    });
    if (!hasil.ok) throw new Error(hasil.pesan || "Profil gagal disimpan.");
    state.user = hasil.user;
    tulisCache(KEY_NAMA, state.user.nama);
  }

  // Menghapus ruang (khusus admin). Reservasi pada ruang itu ikut terhapus di database.
  function hapusRuang(id) {
    var hasil = mintaSinkron("POST", "ruang.php?aksi=hapus", { id: id });
    if (!hasil.ok) return hasil;
    muatData();
    return hasil;
  }

  function keluarUser() {
    mintaSinkron("POST", "auth.php?aksi=logout");
    localStorage.removeItem(KEY_NAMA);
    window.location.replace("login.html");
  }

  function keluarAdmin(tujuan) {
    mintaSinkron("POST", "auth.php?aksi=logout_admin");
    window.location.replace(tujuan || "login-admin.html");
  }

  /* ---------- penjaga halaman ---------- */
  function halamanSaatIni() {
    var nama = window.location.pathname.split("/").pop() || "beranda.html";
    return nama + window.location.search;
  }

  function sembunyikanHalaman() {
    document.documentElement.style.visibility = "hidden";
  }
  function tampilkanHalaman() {
    document.documentElement.style.visibility = "";
  }

  function wajibUser() {
    sembunyikanHalaman();
    if (!state.user) {
      window.location.replace("login.html?next=" + encodeURIComponent(halamanSaatIni()));
      return null;
    }
    tampilkanHalaman();
    return state.user;
  }

  function wajibAdmin() {
    sembunyikanHalaman();
    if (!state.admin) {
      window.location.replace("login-admin.html");
      return null;
    }
    tampilkanHalaman();
    return state.admin;
  }

  // Hanya terima tujuan berupa nama file .html lokal (cegah open redirect)
  function tujuanAman(next, fallback) {
    if (typeof next === "string" && /^[A-Za-z0-9_\-]+\.html(\?[A-Za-z0-9_\-=&%.]*)?$/.test(next)) {
      return next;
    }
    return fallback;
  }

  /* ---------- kepemilikan reservasi ---------- */
  function milikUser(item, user) {
    if (!user || !item) return false;
    return item.milik === true || (!!item.userId && item.userId === user.email);
  }

  function inisial(nama) {
    return (
      String(nama || "")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(function (b) {
          return b[0] ? b[0].toUpperCase() : "";
        })
        .join("") || "?"
    );
  }

  // Bersihkan sisa data versi lama (akun & hash password di browser)
  ["ruangkuUsers", "ruangkuAdmins", "ruangkuSession", "ruangkuAdminSession", "ruangkuProfilUser"].forEach(function (k) {
    try { localStorage.removeItem(k); } catch (e) {}
  });

  muatData();

  window.RuangAuth = {
    pastikanAkunAwal: pastikanAkunAwal,
    daftarUser: daftarUser,
    loginUser: loginUser,
    loginAdmin: loginAdmin,
    userAktif: userAktif,
    adminAktif: adminAktif,
    simpanUser: simpanUser,
    hapusRuang: hapusRuang,
    keluarUser: keluarUser,
    keluarAdmin: keluarAdmin,
    wajibUser: wajibUser,
    wajibAdmin: wajibAdmin,
    tujuanAman: tujuanAman,
    milikUser: milikUser,
    inisial: inisial,
    tampilkanHalaman: tampilkanHalaman,
    muatUlang: muatData
  };
})();

/* ---------- foto: perkecil sebelum disimpan, dan tampilkan di header ---------- */
(function () {
  "use strict";

  // Mengubah file gambar menjadi data URL JPEG yang kecil supaya muat di localStorage
  function kompres(file, sisiMax, mutu) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error("File harus berupa gambar (JPG, PNG, atau WEBP)."));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var skala = Math.min(1, sisiMax / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * skala));
        canvas.height = Math.max(1, Math.round(img.height * skala));
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff"; // PNG transparan tidak jadi hitam
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", mutu));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Gambar tidak bisa dibaca. Coba file lain."));
      };
      img.src = url;
    });
  }

  // Foto hasil upload tidak disalin ke tiap reservasi (hemat penyimpanan)
  function ringkas(gambar) {
    return /^data:/.test(gambar || "") ? "" : gambar;
  }

  window.RuangFoto = { kompres: kompres, ringkas: ringkas };

  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(function () {
      var user = window.RuangAuth.userAktif();
      if (!user || !user.foto) return;
      ["inisialProfilBeranda", "inisialProfilRuang", "inisialUser", "inisialTopbar"].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var img = document.createElement("img");
        img.src = user.foto;
        img.alt = "Foto profil";
        img.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;border-radius:50%;display:block";
        el.textContent = "";
        el.appendChild(img);
      });
    }, 0);
  });
})();

/* ---------- jam peminjaman: bebas pilih, paling lama 5 jam ---------- */
(function () {
  "use strict";
  var MAKS_MENIT = 5 * 60;
  var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];

  function menit(jam) {
    var p = String(jam).split(":");
    return Number(p[0]) * 60 + Number(p[1]);
  }

  // "09:00 - 11:00" atau "08:00-17:00" -> [540, 660]
  function rentang(teks) {
    var m = String(teks || "").match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
    return m ? [menit(m[1]), menit(m[2])] : null;
  }

  // Jam yang sudah dipesan untuk satu ruang pada satu tanggal (YYYY-MM-DD)
  function terisi(namaRuang, tanggalISO) {
    if (!tanggalISO) return [];
    var p = tanggalISO.split("-").map(Number);
    var tanggal = p[2] + " " + BULAN[p[1] - 1] + " " + p[0];
    var daftar = [];
    try { daftar = JSON.parse(localStorage.getItem("ruangkuReservasi") || "[]"); } catch (e) {}
    return daftar
      .filter(function (r) {
        return r.ruang === namaRuang && r.tanggal === tanggal &&
          r.kategori !== "riwayat" && !/tolak|batal/i.test(r.status || "");
      })
      .map(function (r) { return r.waktu; })
      .sort();
  }

  // Mengembalikan pesan kesalahan, atau "" kalau jamnya boleh dipakai
  function cek(ruang, tanggalISO, mulai, selesai) {
    if (!mulai || !selesai) return "Isi jam mulai dan jam selesai.";
    var a = menit(mulai), b = menit(selesai);
    if (b <= a) return "Jam selesai harus setelah jam mulai.";
    if (b - a > MAKS_MENIT) return "Peminjaman paling lama 5 jam.";
    var buka = rentang(ruang.jam || "08:00-17:00");
    if (buka && (a < buka[0] || b > buka[1])) return ruang.nama + " hanya buka pukul " + ruang.jam + ".";
    var bentrok = terisi(ruang.nama, tanggalISO).filter(function (w) {
      var r = rentang(w);
      return r && a < r[1] && b > r[0];
    });
    return bentrok.length ? "Bertabrakan dengan reservasi jam " + bentrok.join(", ") + "." : "";
  }

  function info(ruang, tanggalISO) {
    var daftar = terisi(ruang.nama, tanggalISO);
    return "Paling lama 5 jam. Jam buka " + (ruang.jam || "08:00-17:00") + "." +
      (daftar.length ? " Sudah dipesan: " + daftar.join(", ") + "." : "");
  }

  window.RuangJam = { rentang: rentang, terisi: terisi, cek: cek, info: info };
})();
