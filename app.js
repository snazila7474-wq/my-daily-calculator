// app.js — My Daily Calculated (Welcome + Auth Terpisah + Portal Admin Sidebar + Portal User Spreadsheet)

const SESSION_KEY = "mdc_active_session";

function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
}
function setSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

let authMessage = "";
let authMsgType = ""; // 'error' | 'success'
let adminCharts = [];
let adminFilterMinggu = "all";
let adminFilterTempat = "all";
let adminTab = "home"; // 'home' | 'data' | 'about'

// ==========================================
// 1. PORTAL AWAL (WELCOME PAGE)
// ==========================================
function renderWelcomePage() {
  return `
    <div class="min-h-screen flex flex-col justify-between bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 text-white">
      <header class="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-teal-500 flex items-center justify-center font-bold text-slate-950 text-lg shadow-lg shadow-teal-500/20">
            M
          </div>
          <span class="font-bold text-lg tracking-tight">My Daily Calculated</span>
        </div>

        <div class="flex items-center gap-3">
          <a href="#/user-signin" class="px-4 py-2 text-sm font-medium text-slate-200 hover:text-white transition">
            Sign In
          </a>
          <a href="#/user-signup" class="px-4 py-2 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 transition shadow">
            Sign Up
          </a>
        </div>
      </header>

      <main class="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-3xl mx-auto">
        <span class="inline-block px-3.5 py-1 mb-5 text-xs font-semibold tracking-wider uppercase rounded-full bg-teal-500/15 text-teal-300 border border-teal-400/25">
          Sistem Manajemen & Analitik Keuangan
        </span>
        <h1 class="text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight mb-4">
          Selamat Datang di <span class="text-teal-400">My Daily Calculated</span>
        </h1>
        <p class="text-slate-300 text-base sm:text-lg leading-relaxed">
          Catat pengeluaran harianmu dengan rapi, pantau kebiasaan keuangan setiap minggu, dan lihat hasil evaluasi secara otomatis dalam satu tempat.
        </p>
      </main>

      <footer class="w-full max-w-6xl mx-auto px-6 py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
        <span>&copy; 2026 My Daily Calculated</span>
        <a href="#/admin-signin" class="text-amber-400/90 hover:text-amber-300 font-medium transition">
          Masuk ke Portal Admin &rarr;
        </a>
      </footer>
    </div>
  `;
}

// ==========================================
// 2. PORTAL AUTH USER (TERPISAH — USERNAME DARI SPREADSHEET)
// ==========================================
function renderUserAuth(mode) {
  const isSignIn = mode === "signin";
  return `
    <div class="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white">
      <div class="w-full max-w-md mb-4">
        <a href="#/" class="text-xs text-teal-300 hover:text-teal-200 font-medium">&larr; Kembali ke Beranda</a>
      </div>

      <div class="w-full max-w-md bg-white/10 backdrop-blur-md border border-teal-400/25 rounded-2xl p-6 shadow-2xl">
        <div class="text-center mb-5">
          <span class="inline-block px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold mb-2">
            Portal User
          </span>
          <h2 class="text-2xl font-bold">${isSignIn ? "Sign In User" : "Sign Up User"}</h2>
          <p class="text-xs text-slate-300 mt-1">My Daily Calculated</p>
        </div>

        ${
          authMessage
            ? `
          <div class="mb-4 px-3 py-2 rounded-lg text-xs font-medium ${authMsgType === "error" ? "bg-rose-500/20 text-rose-200 border border-rose-400/30" : "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"}">
            ${authMessage}
          </div>
        `
            : ""
        }

        ${
          isSignIn
            ? `
          <form onsubmit="handleSignIn(event, 'user')" class="space-y-4">
            <div>
              <label class="block text-xs text-slate-300 mb-1">Username</label>
              <input id="login-email" type="text" required placeholder="arvita"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Password</label>
              <input id="login-password" type="password" required placeholder="••••••••"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400" />
            </div>
            <button type="submit" id="btn-login-submit" class="w-full py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm transition">
              Masuk sebagai User
            </button>
          </form>
          <p class="mt-4 text-center text-xs text-slate-400">
            Belum punya akun? <a href="#/user-signup" onclick="clearMsg()" class="text-teal-300 hover:underline font-medium">Sign Up di sini</a>
          </p>
          <div class="mt-3 pt-3 border-t border-white/10 text-xs text-slate-400 text-center">
            Contoh: <span class="text-slate-200 font-mono">arvita / arvita_123</span>
          </div>
        `
            : `
          <form onsubmit="handleSignUp(event, 'user')" class="space-y-3.5">
            <div>
              <label class="block text-xs text-slate-300 mb-1">Nama Lengkap</label>
              <input id="reg-nama" type="text" required
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-white/15 text-sm text-white focus:outline-none focus:border-teal-400" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Email</label>
              <input id="reg-email" type="email" required placeholder="nama@email.com"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Password</label>
              <input id="reg-password" type="password" required minlength="6" placeholder="Minimal 6 karakter"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/60 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm transition">
              Daftar Akun User
            </button>
          </form>
          <p class="mt-4 text-center text-xs text-slate-400">
            Sudah punya akun? <a href="#/user-signin" onclick="clearMsg()" class="text-teal-300 hover:underline font-medium">Sign In di sini</a>
          </p>
        `
        }
      </div>
    </div>
  `;
}

// ==========================================
// 3. PORTAL AUTH ADMIN (TERPISAH)
// ==========================================
function renderAdminAuth(mode) {
  const isSignIn = mode === "signin";
  return `
    <div class="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/60 text-white">
      <div class="w-full max-w-md mb-4">
        <a href="#/" class="text-xs text-amber-300 hover:text-amber-200 font-medium">&larr; Kembali ke Beranda</a>
      </div>

      <div class="w-full max-w-md bg-slate-900/80 backdrop-blur-md border border-amber-400/30 rounded-2xl p-6 shadow-2xl">
        <div class="text-center mb-5">
          <span class="inline-block px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-semibold mb-2">
            Portal Admin
          </span>
          <h2 class="text-2xl font-bold">${isSignIn ? "Sign In Admin" : "Sign Up Admin"}</h2>
          <p class="text-xs text-slate-400 mt-1">Panel Pengelola — My Daily Calculated</p>
        </div>

        ${
          authMessage
            ? `
          <div class="mb-4 px-3 py-2 rounded-lg text-xs font-medium ${authMsgType === "error" ? "bg-rose-500/20 text-rose-200 border border-rose-400/30" : "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"}">
            ${authMessage}
          </div>
        `
            : ""
        }

        ${
          isSignIn
            ? `
          <form onsubmit="handleSignIn(event, 'admin')" class="space-y-4">
            <div>
              <label class="block text-xs text-slate-300 mb-1">Email Admin</label>
              <input id="login-email" type="email" required placeholder="admin@costwise.id"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Password</label>
              <input id="login-password" type="password" required placeholder="••••••••"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400" />
            </div>
            <button type="submit" id="btn-login-submit" class="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition">
              Masuk sebagai Admin
            </button>
          </form>
          <p class="mt-4 text-center text-xs text-slate-400">
            Belum punya akun admin? <a href="#/admin-signup" onclick="clearMsg()" class="text-amber-300 hover:underline font-medium">Sign Up Admin</a>
          </p>
          <div class="mt-3 pt-3 border-t border-white/10 text-xs text-slate-400 text-center">
            Demo: <span class="text-slate-200 font-mono">admin@costwise.id / admin123</span>
          </div>
        `
            : `
          <form onsubmit="handleSignUp(event, 'admin')" class="space-y-3.5">
            <div>
              <label class="block text-xs text-slate-300 mb-1">Nama Lengkap</label>
              <input id="reg-nama" type="text" required
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Email Admin</label>
              <input id="reg-email" type="email" required
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400" />
            </div>
            <div>
              <label class="block text-xs text-slate-300 mb-1">Password</label>
              <input id="reg-password" type="password" required minlength="6" placeholder="Minimal 6 karakter"
                class="w-full px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition">
              Daftar Akun Admin
            </button>
          </form>
          <p class="mt-4 text-center text-xs text-slate-400">
            Sudah punya akun admin? <a href="#/admin-signin" onclick="clearMsg()" class="text-amber-300 hover:underline font-medium">Sign In Admin</a>
          </p>
        `
        }
      </div>
    </div>
  `;
}

// ==========================================
// 4. PORTAL ADMIN (SIDEBAR: HOME, DATA & ANALITIK, ABOUT)
// ==========================================
function switchAdminTab(tab) {
  adminTab = tab;
  renderCurrentView();
}

function destroyAdminCharts() {
  adminCharts.forEach((c) => c.destroy());
  adminCharts = [];
}

function getFilteredAdminEntries() {
  return getEntries().filter((e) => {
    const matchMinggu = adminFilterMinggu === "all" || e.minggu === Number(adminFilterMinggu);
    const matchTempat = adminFilterTempat === "all" || e.tempatTinggal === adminFilterTempat;
    return matchMinggu && matchTempat;
  });
}

function hitungModus(arr) {
  if (!arr.length) return "-";
  const counts = {};
  arr.forEach((val) => {
    counts[val] = (counts[val] || 0) + 1;
  });
  return Object.keys(counts).reduce((a, b) => (counts[a] >= counts[b] ? a : b));
}

function renderAdminHome(session) {
  const allEntries = getEntries();
  const uniqueUsers = new Set(allEntries.map((e) => e.userId)).size;
  const avgIndeks = allEntries.length ? (allEntries.reduce((s, e) => s + e.indeksPengelolaan, 0) / allEntries.length).toFixed(1) : "0.0";

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 grid grid-cols-1 lg:grid-cols-2">
        <div class="p-8 flex flex-col justify-center">
          <span class="inline-block w-fit px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold mb-4">
            Portal Utama Admin
          </span>
          <h2 class="text-3xl font-extrabold text-slate-900 leading-tight mb-3">
            Selamat Datang, ${session.nama}!
          </h2>
          <p class="text-slate-600 text-sm leading-relaxed mb-6">
            Gunakan panel ini untuk memantau perkembangan pengelolaan keuangan mahasiswa secara kumulatif selama 4 minggu, meninjau grafik statistik deskriptif, serta mengekspor data untuk analisis lanjutan.
          </p>
          <div class="flex flex-wrap gap-3">
            <button onclick="switchAdminTab('data')" class="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition shadow-sm">
              Buka Data & Analitik &rarr;
            </button>
            <button onclick="switchAdminTab('about')" class="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition">
              Tentang Sistem
            </button>
          </div>
        </div>

        <div class="bg-slate-900 min-h-[260px] relative flex items-center justify-center overflow-hidden">
          <img
            src="Logo.jpg"
            alt="Logo My Daily Calculated"
            class="w-full h-full object-cover"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
          />
          <div class="hidden absolute inset-0 flex-col items-center justify-center text-center p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-amber-900/60 text-white">
            <div class="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-2xl mb-3">
              📊
            </div>
            <p class="font-semibold text-sm">Tempat Gambar Logo</p>
            <p class="text-xs text-slate-300 mt-1">Simpan gambar dengan nama <code class="bg-white/10 px-1.5 py-0.5 rounded">Logo.jpg</code> di folder yang sama dengan <code class="bg-white/10 px-1.5 py-0.5 rounded">index.html</code></p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <p class="text-xs font-medium text-slate-500 uppercase">Total Responden</p>
          <p class="text-3xl font-extrabold text-slate-900 mt-1">${uniqueUsers} User</p>
          <p class="text-xs text-slate-500 mt-1">Data teranonimisasi (aman privasi)</p>
        </div>
        <div class="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <p class="text-xs font-medium text-slate-500 uppercase">Total Catatan Kumulatif</p>
          <p class="text-3xl font-extrabold text-slate-900 mt-1">${allEntries.length} Entri</p>
          <p class="text-xs text-slate-500 mt-1">Tersebar dari Minggu 1 hingga Minggu 4</p>
        </div>
        <div class="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <p class="text-xs font-medium text-slate-500 uppercase">Rata-rata Indeks</p>
          <p class="text-3xl font-extrabold text-amber-600 mt-1">${avgIndeks}%</p>
          <p class="text-xs text-slate-500 mt-1">Indeks pengelolaan keuangan global</p>
        </div>
      </div>
    </div>
  `;
}

function renderAdminDataTab() {
  const allEntries = getEntries();
  const filtered = getFilteredAdminEntries();
  const uniqueUsers = new Set(filtered.map((e) => e.userId)).size;
  const totalEntri = filtered.length;
  const avgIndeks = totalEntri ? (filtered.reduce((s, e) => s + e.indeksPengelolaan, 0) / totalEntri).toFixed(1) : "0.0";
  const modusKategori = hitungModus(filtered.map((e) => e.kategoriPengeluaran));

  return `
    <div class="space-y-6">
      <div class="bg-white rounded-xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="font-bold text-slate-900">Data & Analitik Kumulatif User</h2>
          <p class="text-xs text-slate-500">Menampilkan ${totalEntri} dari ${allEntries.length} total catatan (4 minggu)</p>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <select onchange="onAdminFilterChange('minggu', this.value)"
            class="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-slate-50 focus:outline-none focus:border-amber-500">
            <option value="all" ${adminFilterMinggu === "all" ? "selected" : ""}>Semua Minggu (1–4)</option>
            <option value="1" ${adminFilterMinggu === "1" ? "selected" : ""}>Minggu 1</option>
            <option value="2" ${adminFilterMinggu === "2" ? "selected" : ""}>Minggu 2</option>
            <option value="3" ${adminFilterMinggu === "3" ? "selected" : ""}>Minggu 3</option>
            <option value="4" ${adminFilterMinggu === "4" ? "selected" : ""}>Minggu 4</option>
          </select>

          <select onchange="onAdminFilterChange('tempat', this.value)"
            class="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-slate-50 focus:outline-none focus:border-amber-500">
            <option value="all" ${adminFilterTempat === "all" ? "selected" : ""}>Semua Tempat Tinggal</option>
            <option value="Kost" ${adminFilterTempat === "Kost" ? "selected" : ""}>Kost</option>
            <option value="Rumah" ${adminFilterTempat === "Rumah" ? "selected" : ""}>Rumah</option>
            <option value="Asrama" ${adminFilterTempat === "Asrama" ? "selected" : ""}>Asrama</option>
          </select>

          <button onclick="exportAdminCSV()" class="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition">
            Ekspor CSV (RStudio)
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <p class="text-xs font-medium text-slate-500 uppercase">User Aktif</p>
          <p class="text-3xl font-extrabold text-slate-900 mt-1">${uniqueUsers}</p>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <p class="text-xs font-medium text-slate-500 uppercase">Total Entri</p>
          <p class="text-3xl font-extrabold text-slate-900 mt-1">${totalEntri}</p>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <p class="text-xs font-medium text-slate-500 uppercase">Rata-rata Indeks</p>
          <p class="text-3xl font-extrabold text-amber-600 mt-1">${avgIndeks}%</p>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <p class="text-xs font-medium text-slate-500 uppercase">Modus Pengeluaran</p>
          <p class="text-xl font-extrabold text-slate-900 mt-2 truncate" title="${modusKategori}">${modusKategori}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Tren Rata-rata Indeks Pengelolaan (Minggu 1–4)</h3>
          <div class="h-64"><canvas id="chart-tren"></canvas></div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Distribusi & Modus Kategori Pengeluaran</h3>
          <div class="h-64"><canvas id="chart-kategori"></canvas></div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Frekuensi & Persentase Tempat Tinggal</h3>
          <div class="h-64"><canvas id="chart-tempat"></canvas></div>
        </div>
        <div class="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Distribusi Frekuensi Skor Likert (Perilaku)</h3>
          <div class="h-64"><canvas id="chart-likert"></canvas></div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div class="p-5 border-b border-slate-200">
          <h3 class="font-bold text-slate-900">Tabel Data Kumulatif User</h3>
          <p class="text-xs text-slate-500">Klik Detail untuk melihat riwayat mingguan tiap user</p>
        </div>
        <div class="overflow-x-auto max-h-96 overflow-y-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-slate-600 text-xs uppercase sticky top-0 border-b border-slate-200">
              <tr>
                <th class="px-4 py-3">ID Entri</th>
                <th class="px-4 py-3">User</th>
                <th class="px-4 py-3">Minggu</th>
                <th class="px-4 py-3">Tempat Tinggal</th>
                <th class="px-4 py-3">Pengeluaran Terbesar</th>
                <th class="px-4 py-3 text-center">Skor (3–15)</th>
                <th class="px-4 py-3 text-center">Indeks (%)</th>
                <th class="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${
                filtered.length === 0
                  ? `
                <tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Tidak ada data untuk filter ini.</td></tr>
              `
                  : filtered
                      .map(
                        (row) => `
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-2.5 font-mono text-xs text-slate-500">${row.entryId}</td>
                  <td class="px-4 py-2.5 font-medium text-slate-800">${row.namaUser}</td>
                  <td class="px-4 py-2.5">Minggu ${row.minggu}</td>
                  <td class="px-4 py-2.5">${row.tempatTinggal}</td>
                  <td class="px-4 py-2.5">${row.kategoriPengeluaran}</td>
                  <td class="px-4 py-2.5 text-center font-semibold">${row.skorPengelolaan}</td>
                  <td class="px-4 py-2.5 text-center">
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold ${row.indeksPengelolaan >= 73.33 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">
                      ${row.indeksPengelolaan}%
                    </span>
                  </td>
                  <td class="px-4 py-2.5 text-center space-x-2">
                    <button onclick="openUserDetail('${row.userId}')" class="text-xs text-sky-600 hover:underline font-medium">Detail</button>
                    <button onclick="deleteAdminEntry('${row.entryId}')" class="text-xs text-rose-600 hover:underline font-medium">Hapus</button>
                  </td>
                </tr>
              `,
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderAdminAbout() {
  return `
    <div class="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 max-w-3xl space-y-5">
      <div>
        <span class="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold mb-2">Tentang Sistem</span>
        <h2 class="text-2xl font-bold text-slate-900">My Daily Calculated</h2>
        <p class="text-sm text-slate-600 mt-2 leading-relaxed">
          My Daily Calculated adalah aplikasi web interaktif untuk pencatatan dan pemantauan pengelolaan keuangan mahasiswa. Portal Admin dirancang khusus untuk menganalisis pola pengeluaran secara kumulatif tanpa mengekspos identitas asli responden.
        </p>
      </div>

      <div class="border-t border-slate-200 pt-5">
        <h3 class="font-bold text-slate-900 text-sm mb-2">Metode Uji Validasi (Statistika Deskriptif)</h3>
        <ul class="text-sm text-slate-600 space-y-1.5 list-disc list-inside">
          <li><b>Frekuensi & Persentase:</b> Distribusi responden berdasarkan tempat tinggal dan karakteristik.</li>
          <li><b>Modus:</b> Kategori pengeluaran terbesar yang paling sering dipilih.</li>
          <li><b>Median:</b> Nilai tengah dari data ordinal (skala Likert 1–5).</li>
          <li><b>Distribusi Frekuensi:</b> Sebaran perilaku perencanaan, pengendalian, dan kebiasaan menabung.</li>
        </ul>
      </div>

      <div class="border-t border-slate-200 pt-5">
        <h3 class="font-bold text-slate-900 text-sm mb-2">Sumber Data</h3>
        <p class="text-sm text-slate-600 leading-relaxed">
          Data <b>Minggu 1</b> bersumber dari 20 responden unik (telah dibersihkan dan dianonimkan menjadi User 01–User 20). Data <b>Minggu 2–4</b> merupakan pengembangan sintetis yang mengikuti pola dasar masing-masing responden sehingga menghasilkan 80 entri kumulatif.
        </p>
      </div>
    </div>
  `;
}

function renderAdminDashboard(session) {
  const navBtn = (id, label, icon) => {
    const active = adminTab === id;
    return `
      <button onclick="switchAdminTab('${id}')"
        class="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition ${active ? "bg-amber-400 text-slate-950 font-semibold shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"}">
        <span>${icon}</span>
        <span>${label}</span>
      </button>
    `;
  };

  let contentHtml = "";
  if (adminTab === "home") contentHtml = renderAdminHome(session);
  else if (adminTab === "data") contentHtml = renderAdminDataTab();
  else if (adminTab === "about") contentHtml = renderAdminAbout();

  return `
    <div class="min-h-screen flex bg-slate-100 text-slate-800">
      <aside class="w-64 bg-slate-900 text-white flex flex-col justify-between p-5 shrink-0 sticky top-0 h-screen">
        <div>
          <div class="flex items-center gap-3 mb-8 px-1">
            <div class="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center justify-center text-lg">
              A
            </div>
            <div>
              <h1 class="font-bold text-sm leading-tight">My Daily Calculated</h1>
              <p class="text-[11px] text-amber-300">Portal Admin</p>
            </div>
          </div>

          <nav class="space-y-1.5">
            ${navBtn("home", "Home", "🏠")}
            ${navBtn("data", "Data & Analitik", "📊")}
            ${navBtn("about", "About", "ℹ️")}
          </nav>
        </div>

        <div class="border-t border-white/10 pt-4 space-y-3">
          <div class="px-2">
            <p class="text-xs font-semibold text-white truncate">${session.nama}</p>
            <p class="text-[11px] text-slate-400 truncate">${session.email}</p>
          </div>
          <button onclick="logout()" class="w-full py-2 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-semibold transition">
            Logout
          </button>
        </div>
      </aside>

      <main class="flex-1 p-6 lg:p-8 overflow-x-hidden">
        ${contentHtml}
      </main>

      <div id="detail-modal" class="hidden fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl">
          <div class="flex justify-between items-center mb-4">
            <h3 id="modal-title" class="text-lg font-bold text-slate-900">Detail User</h3>
            <button onclick="closeUserDetail()" class="text-slate-400 hover:text-slate-700 text-xl font-bold">&times;</button>
          </div>
          <div id="modal-body" class="text-sm text-slate-700"></div>
        </div>
      </div>
    </div>
  `;
}

function initAdminCharts() {
  destroyAdminCharts();
  if (adminTab !== "data") return;

  const filtered = getFilteredAdminEntries();

  const trenLabels = ["Minggu 1", "Minggu 2", "Minggu 3", "Minggu 4"];
  const trenData = [1, 2, 3, 4].map((m) => {
    const sub = filtered.filter((e) => e.minggu === m);
    if (!sub.length) return null;
    return Number((sub.reduce((s, e) => s + e.indeksPengelolaan, 0) / sub.length).toFixed(1));
  });

  adminCharts.push(
    new Chart(document.getElementById("chart-tren"), {
      type: "line",
      data: {
        labels: trenLabels,
        datasets: [
          {
            label: "Rata-rata Indeks (%)",
            data: trenData,
            borderColor: "#f59e0b",
            backgroundColor: "rgba(245, 158, 11, 0.15)",
            tension: 0.3,
            fill: true,
            spanGaps: true,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } },
    }),
  );

  const katCounts = {};
  filtered.forEach((e) => {
    katCounts[e.kategoriPengeluaran] = (katCounts[e.kategoriPengeluaran] || 0) + 1;
  });
  adminCharts.push(
    new Chart(document.getElementById("chart-kategori"), {
      type: "bar",
      data: {
        labels: Object.keys(katCounts),
        datasets: [{ label: "Jumlah Entri", data: Object.values(katCounts), backgroundColor: "#0d9488" }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    }),
  );

  const tmpCounts = {};
  filtered.forEach((e) => {
    tmpCounts[e.tempatTinggal] = (tmpCounts[e.tempatTinggal] || 0) + 1;
  });
  adminCharts.push(
    new Chart(document.getElementById("chart-tempat"), {
      type: "doughnut",
      data: {
        labels: Object.keys(tmpCounts),
        datasets: [{ data: Object.values(tmpCounts), backgroundColor: ["#0284c7", "#10b981", "#f59e0b"] }],
      },
      options: { responsive: true, maintainAspectRatio: false },
    }),
  );

  const likertLabels = ["Skor 1", "Skor 2", "Skor 3", "Skor 4", "Skor 5"];
  const countSkala = (field) => [1, 2, 3, 4, 5].map((v) => filtered.filter((e) => e[field] === v).length);

  adminCharts.push(
    new Chart(document.getElementById("chart-likert"), {
      type: "bar",
      data: {
        labels: likertLabels,
        datasets: [
          { label: "Perencanaan", data: countSkala("perencanaanAnggaran"), backgroundColor: "#6366f1" },
          { label: "Pengendalian", data: countSkala("pengendalianPengeluaran"), backgroundColor: "#14b8a6" },
          { label: "Menabung", data: countSkala("kebiasaanMenabung"), backgroundColor: "#f59e0b" },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    }),
  );
}

function onAdminFilterChange(type, value) {
  if (type === "minggu") adminFilterMinggu = value;
  if (type === "tempat") adminFilterTempat = value;
  renderCurrentView();
}

function deleteAdminEntry(entryId) {
  if (!confirm(`Hapus catatan ${entryId}?`)) return;
  const updated = getEntries().filter((e) => e.entryId !== entryId);
  saveEntries(updated);
  renderCurrentView();
}

function openUserDetail(userId) {
  const entries = getEntries()
    .filter((e) => e.userId === userId)
    .sort((a, b) => a.minggu - b.minggu);
  if (!entries.length) return;
  document.getElementById("modal-title").textContent = `Riwayat 4 Minggu — ${entries[0].namaUser} (${userId})`;
  document.getElementById("modal-body").innerHTML = `
    <p class="mb-3 text-xs text-slate-500">Tempat Tinggal: <b>${entries[0].tempatTinggal}</b> | Pemasukan: <b>${PEMASUKAN_LABEL[entries[0].skorPemasukan] || "-"}</b></p>
    <table class="w-full text-xs text-left border border-slate-200 rounded-lg overflow-hidden">
      <thead class="bg-slate-50 text-slate-600">
        <tr>
          <th class="p-2">Minggu</th>
          <th class="p-2">Kategori Terbesar</th>
          <th class="p-2 text-center">Rencana</th>
          <th class="p-2 text-center">Kendali</th>
          <th class="p-2 text-center">Nabung</th>
          <th class="p-2 text-center">Indeks (%)</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${entries
          .map(
            (r) => `
          <tr>
            <td class="p-2 font-medium">Minggu ${r.minggu}</td>
            <td class="p-2">${r.kategoriPengeluaran}</td>
            <td class="p-2 text-center">${r.perencanaanAnggaran}</td>
            <td class="p-2 text-center">${r.pengendalianPengeluaran}</td>
            <td class="p-2 text-center">${r.kebiasaanMenabung}</td>
            <td class="p-2 text-center font-semibold">${r.indeksPengelolaan}%</td>
          </tr>
        `,
          )
          .join("")}
      </tbody>
    </table>
  `;
  document.getElementById("detail-modal").classList.remove("hidden");
}

function closeUserDetail() {
  document.getElementById("detail-modal").classList.add("hidden");
}

function exportAdminCSV() {
  const rows = getFilteredAdminEntries();
  if (!rows.length) return alert("Tidak ada data untuk diekspor.");
  const headers = [
    "ID_Entri",
    "ID_User",
    "Nama_User",
    "Minggu",
    "Tempat_Tinggal",
    "Skor_Pemasukan",
    "Kategori_Pengeluaran",
    "Perencanaan_Anggaran",
    "Pengendalian_Pengeluaran",
    "Kebiasaan_Menabung",
    "Skor_Pengelolaan",
    "Indeks_Pengelolaan",
  ];
  const csvLines = [headers.join(";")];
  rows.forEach((r) => {
    csvLines.push(
      [r.entryId, r.userId, r.namaUser, r.minggu, r.tempatTinggal, r.skorPemasukan, r.kategoriPengeluaran, r.perencanaanAnggaran, r.pengendalianPengeluaran, r.kebiasaanMenabung, r.skorPengelolaan, r.indeksPengelolaan].join(";"),
    );
  });
  const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "Data_Kumulatif_MyDailyCalculated.csv";
  link.click();
}

// ==========================================
// 5. LOGIKA AUTENTIKASI (TERHUBUNG KE GOOGLE SPREADSHEET)
// ==========================================
function clearMsg() {
  authMessage = "";
  authMsgType = "";
}

async function handleSignIn(e, role) {
  e.preventDefault();
  const identifier = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const btn = document.getElementById("btn-login-submit");

  if (btn) {
    btn.disabled = true;
    btn.textContent = "Memeriksa...";
  }

  let found = null;
  if (role === "user") {
    const sheetUsers = await fetchMasterUsersFromSheet();
    const matched = sheetUsers.find((u) => String(u.username).trim().toLowerCase() === identifier && String(u.password).trim() === password);
    if (matched) {
      found = { ...matched, role: "user", email: matched.username + "@costwise.id" };
    } else {
      found = getUsers().find((u) => u.email.toLowerCase() === identifier && u.password === password && u.role === "user");
    }
  } else {
    found = getUsers().find((u) => u.email.toLowerCase() === identifier && u.password === password && u.role === "admin");
  }

  if (btn) {
    btn.disabled = false;
    btn.textContent = role === "admin" ? "Masuk sebagai Admin" : "Masuk sebagai User";
  }

  if (!found) {
    authMessage = `Username/Email atau password salah untuk akun ${role.toUpperCase()}.`;
    authMsgType = "error";
    renderCurrentView();
    return;
  }

  clearMsg();
  setSession(found);
  if (role === "admin") adminTab = "home";
  window.location.hash = role === "admin" ? "#/admin" : "#/user";
}

function handleSignUp(e, role) {
  e.preventDefault();
  const nama = document.getElementById("reg-nama").value.trim();
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const password = document.getElementById("reg-password").value;

  const users = getUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    authMessage = "Email sudah terdaftar. Silakan Sign In.";
    authMsgType = "error";
    renderCurrentView();
    return;
  }

  const newUser = {
    id: (role === "admin" ? "ADM" : "U") + String(users.length + 1).padStart(2, "0"),
    nama,
    email,
    password,
    role,
  };

  users.push(newUser);
  saveUsers(users);

  authMessage = `Akun ${role.toUpperCase()} berhasil dibuat! Silakan Sign In.`;
  authMsgType = "success";
  window.location.hash = role === "admin" ? "#/admin-signin" : "#/user-signin";
}

function logout() {
  clearSession();
  clearMsg();
  destroyAdminCharts();
  window.location.hash = "#/";
}

// ==========================================
// 6. ROUTER UTAMA
// ==========================================
function renderCurrentView() {
  const hash = window.location.hash || "#/";
  const app = document.getElementById("app");
  const session = getSession();

  destroyAdminCharts();

  if (hash === "#/user-signin") {
    app.innerHTML = renderUserAuth("signin");
  } else if (hash === "#/user-signup") {
    app.innerHTML = renderUserAuth("signup");
  } else if (hash === "#/admin-signin") {
    app.innerHTML = renderAdminAuth("signin");
  } else if (hash === "#/admin-signup") {
    app.innerHTML = renderAdminAuth("signup");
  } else if (hash === "#/admin") {
    if (!session || session.role !== "admin") {
      window.location.hash = "#/admin-signin";
      return;
    }
    app.innerHTML = renderAdminDashboard(session);
    initAdminCharts();
  } else if (hash === "#/user") {
    if (!session || session.role !== "user") {
      window.location.hash = "#/user-signin";
      return;
    }
    renderUserDashboard(session);
  } else {
    app.innerHTML = renderWelcomePage();
  }
}

window.addEventListener("hashchange", renderCurrentView);
window.addEventListener("load", renderCurrentView);
