// user.js — Entitas User (My Daily Calculated)
// Input Harian 30 Hari + Analisis Statistik Deskriptif + Sync Google Spreadsheet

const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzPeYz3aTn_inTlpNcT9RlVp3rNQEEUvimX8fTOCGvfu80GXc21_B1KJFcBNIeth2WK/exec";

// Mengambil daftar 20 akun LANGSUNG dari tab Master_Users di Google Spreadsheet
async function fetchMasterUsersFromSheet() {
  const res = await fetch(GAS_WEBAPP_URL, { redirect: "follow" });
  if (!res.ok) throw new Error("HTTP " + res.status + " dari Apps Script");
  const text = await res.text();
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error("Format data bukan JSON array");
  return data;
}

// Kategori & Variabel Keuangan Nyata untuk Analisis Statistik
const KATEGORI_HARIAN = ["Makan dan Minum", "Transportasi", "Kebutuhan Kost / Rumah", "Akademik / Kuliah", "Gaya Hidup / Nongkrong", "Belanja Online / Lainnya"];

const METODE_BAYAR = ["Cash / Tunai", "QRIS / E-Wallet", "Transfer Bank"];
const JENIS_KEBUTUHAN = ["Primer (Wajib)", "Sekunder / Gaya Hidup"];

const STORAGE_KEY_DAILY = "mdc_daily_30_entries";

function getUserDailyEntries(userId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY) || "[]");
  return all.filter((e) => e.userId === userId).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}

function saveUserDailyLocal(entry) {
  let all = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY) || "[]");
  all.push(entry);
  localStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify(all));
}

async function kirimKeSpreadsheet(payload) {
  try {
    await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { status: "ok", message: "Berhasil dikirim ke Google Spreadsheet!" };
  } catch (err) {
    return { status: "error", message: "Gagal kirim: " + err.message };
  }
}

// ==========================================
// STATISTICAL ENGINE (MURNI DARI DATA 30 HARI)
// ==========================================
function hitungStatistik(entries) {
  if (!entries.length) {
    return {
      hariTerisi: 0,
      totalPengeluaran: 0,
      rataHarian: 0,
      medianHarian: 0,
      modusKategori: "-",
      persenPrimer: 0,
      persenGayaHidup: 0,
      pengeluaranTertinggi: 0,
      pengeluaranPerHari: {},
    };
  }

  const perHari = {};
  const perKategori = {};
  let totalPrimer = 0;
  let totalGayaHidup = 0;
  let totalPengeluaran = 0;

  entries.forEach((e) => {
    const nom = Number(e.nominal || 0);
    totalPengeluaran += nom;
    perHari[e.tanggal] = (perHari[e.tanggal] || 0) + nom;
    perKategori[e.kategori] = (perKategori[e.kategori] || 0) + nom;
    if (e.jenis === "Primer (Wajib)") totalPrimer += nom;
    else totalGayaHidup += nom;
  });

  const harianVals = Object.values(perHari).sort((a, b) => a - b);
  const hariTerisi = harianVals.length;
  const rataHarian = totalPengeluaran / hariTerisi;

  const mid = Math.floor(hariTerisi / 2);
  const medianHarian = hariTerisi % 2 !== 0 ? harianVals[mid] : (harianVals[mid - 1] + harianVals[mid]) / 2;

  const modusKategori = Object.keys(perKategori).sort((a, b) => perKategori[b] - perKategori[a])[0] || "-";
  const persenPrimer = totalPengeluaran > 0 ? Math.round((totalPrimer / totalPengeluaran) * 100) : 0;
  const persenGayaHidup = totalPengeluaran > 0 ? 100 - persenPrimer : 0;
  const pengeluaranTertinggi = harianVals[harianVals.length - 1] || 0;

  return {
    hariTerisi,
    totalPengeluaran,
    rataHarian,
    medianHarian,
    modusKategori,
    persenPrimer,
    persenGayaHidup,
    pengeluaranTertinggi,
    pengeluaranPerHari: perHari,
    perKategori,
  };
}

function buatRekomendasi(stat) {
  if (stat.hariTerisi === 0) {
    return {
      status: "Belum Ada Data",
      warna: "slate",
      judul: "Mulai catat pengeluaran harianmu",
      saran: ["Input transaksi pertamamu di formulir sebelah kiri.", "Semakin lengkap 30 hari dicatat, semakin akurat analisis statistik (rata-rata, median, dan kategori terbesar) yang muncul."],
    };
  }
  if (stat.persenGayaHidup > 40) {
    return {
      status: "Perlu Pengendalian",
      warna: "amber",
      judul: "Porsi Gaya Hidup / Sekunder cukup tinggi",
      saran: [
        `Pengeluaran sekunder/gaya hidup mencapai ${stat.persenGayaHidup}% dari total.`,
        `Kategori terbesar saat ini adalah "${stat.modusKategori}". Coba kurangi frekuensi pada pos tersebut.`,
        `Targetkan rata-rata harian di bawah Rp ${Math.round(stat.rataHarian * 0.85).toLocaleString("id-ID")}.`,
      ],
    };
  }
  return {
    status: "Pengelolaan Baik",
    warna: "emerald",
    judul: "Pola pengeluaran didominasi kebutuhan primer",
    saran: [
      `Sebesar ${stat.persenPrimer}% pengeluaranmu digunakan untuk kebutuhan wajib.`,
      `Rata-rata pengeluaranmu Rp ${Math.round(stat.rataHarian).toLocaleString("id-ID")}/hari (Median: Rp ${Math.round(stat.medianHarian).toLocaleString("id-ID")}/hari).`,
      "Pertahankan pencatatan harian hingga genap 30 hari untuk evaluasi bulanan.",
    ],
  };
}

let userDailyChart = null;
let userCatChart = null;

function renderUserCharts(stat) {
  const ctxDaily = document.getElementById("userDailyChart");
  if (ctxDaily) {
    if (userDailyChart) userDailyChart.destroy();
    const dates = Object.keys(stat.pengeluaranPerHari).sort();
    const vals = dates.map((d) => stat.pengeluaranPerHari[d]);

    userDailyChart = new Chart(ctxDaily, {
      type: "line",
      data: {
        labels: dates.map((d) => d.slice(5)),
        datasets: [
          {
            label: "Pengeluaran Harian (Rp)",
            data: vals,
            borderColor: "#0d9488",
            backgroundColor: "rgba(13,148,136,0.12)",
            tension: 0.3,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } },
      },
    });
  }

  const ctxCat = document.getElementById("userCatChart");
  if (ctxCat) {
    if (userCatChart) userCatChart.destroy();
    const labels = Object.keys(stat.perKategori || {});
    const data = Object.values(stat.perKategori || {});

    userCatChart = new Chart(ctxCat, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: ["#0d9488", "#0284c7", "#f59e0b", "#6366f1", "#f43f5e", "#64748b"],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    });
  }
}

function renderUserDashboard(session) {
  const entries = getUserDailyEntries(session.id);
  const stat = hitungStatistik(entries);
  const rek = buatRekomendasi(stat);
  const today = new Date().toISOString().split("T")[0];

  const badgeColors = {
    emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
    amber: "bg-amber-100 text-amber-800 border-amber-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const rowsHtml = entries.length
    ? [...entries]
        .reverse()
        .map(
          (e) => `
      <tr class="border-t border-slate-100 hover:bg-slate-50">
        <td class="py-2.5 px-3 font-medium whitespace-nowrap">${e.tanggal}</td>
        <td class="py-2.5 px-3">${e.kategori}</td>
        <td class="py-2.5 px-3 text-xs">${e.jenis}</td>
        <td class="py-2.5 px-3 text-xs">${e.metode}</td>
        <td class="py-2.5 px-3 font-semibold text-teal-700">Rp ${Number(e.nominal).toLocaleString("id-ID")}</td>
        <td class="py-2.5 px-3 text-xs text-slate-500">${e.catatan || "-"}</td>
      </tr>`,
        )
        .join("")
    : `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada transaksi harian. Mulai isi di formulir sebelah kiri.</td></tr>`;

  document.getElementById("app").innerHTML = `
    <div class="min-h-screen bg-slate-50 text-slate-800">
      <header class="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 class="font-bold text-slate-900">My Daily Calculated — Pencatatan 30 Hari</h1>
            <p class="text-xs text-slate-500">Login: <b>${session.nama}</b> (Tab Spreadsheet: ${session.tab || session.id})</p>
          </div>
          <button onclick="logout()" class="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium">Logout</button>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-6 py-6 space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Progres Pencatatan</p>
            <p class="text-2xl font-bold mt-1">${stat.hariTerisi} / 30 Hari</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Total Pengeluaran</p>
            <p class="text-2xl font-bold text-teal-700 mt-1">Rp ${Math.round(stat.totalPengeluaran).toLocaleString("id-ID")}</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Rata-rata / Hari</p>
            <p class="text-2xl font-bold mt-1">Rp ${Math.round(stat.rataHarian).toLocaleString("id-ID")}</p>
            <p class="text-[11px] text-slate-400">Median: Rp ${Math.round(stat.medianHarian).toLocaleString("id-ID")}</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Status Pengelolaan</p>
            <span class="inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold border ${badgeColors[rek.warna]}">${rek.status}</span>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200">
            <h2 class="text-lg font-bold mb-3">Input Pengeluaran Harian</h2>
            <div id="userFormMsg" class="hidden mb-3 p-3 rounded-xl text-xs font-medium"></div>
            <form id="userExpenseForm" class="space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="text-xs font-semibold">Tanggal</label>
                  <input id="uTanggal" type="date" value="${today}" required class="w-full p-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label class="text-xs font-semibold">Nominal (Rp)</label>
                  <input id="uNominal" type="number" min="1" required placeholder="25000" class="w-full p-2 text-sm border rounded-lg" />
                </div>
              </div>
              <div>
                <label class="text-xs font-semibold">Kategori Pengeluaran</label>
                <select id="uKategori" class="w-full p-2 text-sm border rounded-lg">
                  ${KATEGORI_HARIAN.map((k) => `<option value="${k}">${k}</option>`).join("")}
                </select>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="text-xs font-semibold">Jenis Kebutuhan</label>
                  <select id="uJenis" class="w-full p-2 text-sm border rounded-lg">
                    ${JENIS_KEBUTUHAN.map((j) => `<option value="${j}">${j}</option>`).join("")}
                  </select>
                </div>
                <div>
                  <label class="text-xs font-semibold">Metode Bayar</label>
                  <select id="uMetode" class="w-full p-2 text-sm border rounded-lg">
                    ${METODE_BAYAR.map((m) => `<option value="${m}">${m}</option>`).join("")}
                  </select>
                </div>
              </div>
              <div>
                <label class="text-xs font-semibold">Catatan (Opsional)</label>
                <input id="uCatatan" type="text" placeholder="Contoh: Makan siang di kantin" class="w-full p-2 text-sm border rounded-lg" />
              </div>
              <button type="submit" id="btnSubmitUser" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm">
                Simpan ke Spreadsheet
              </button>
            </form>
          </div>

          <div class="lg:col-span-7 space-y-4">
            <div class="bg-white p-6 rounded-2xl border border-slate-200">
              <h2 class="text-lg font-bold mb-2">Analisis & Rekomendasi: ${rek.judul}</h2>
              <ul class="list-disc pl-5 text-sm text-slate-700 space-y-1">
                ${rek.saran.map((s) => `<li>${s}</li>`).join("")}
              </ul>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="bg-white p-4 rounded-2xl border border-slate-200">
                <h3 class="text-sm font-bold mb-2">Tren Pengeluaran Harian</h3>
                <div class="h-48"><canvas id="userDailyChart"></canvas></div>
              </div>
              <div class="bg-white p-4 rounded-2xl border border-slate-200">
                <h3 class="text-sm font-bold mb-2">Proporsi per Kategori</h3>
                <div class="h-48"><canvas id="userCatChart"></canvas></div>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 overflow-x-auto">
          <h2 class="text-lg font-bold mb-3">Riwayat Transaksi Harian (30 Hari)</h2>
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th class="py-2 px-3">Tanggal</th>
                <th class="py-2 px-3">Kategori</th>
                <th class="py-2 px-3">Jenis</th>
                <th class="py-2 px-3">Metode</th>
                <th class="py-2 px-3">Nominal</th>
                <th class="py-2 px-3">Catatan</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </main>
    </div>
  `;

  setTimeout(() => {
    renderUserCharts(stat);
    const form = document.getElementById("userExpenseForm");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnSubmitUser");
        btn.disabled = true;
        btn.textContent = "Mengirim...";

        const tanggal = document.getElementById("uTanggal").value;
        const nominal = Number(document.getElementById("uNominal").value);
        const kategori = document.getElementById("uKategori").value;
        const jenis = document.getElementById("uJenis").value;
        const metode = document.getElementById("uMetode").value;
        const catatan = document.getElementById("uCatatan").value.trim();

        const entry = {
          timestamp: new Date().toISOString(),
          userId: session.id,
          nama: session.nama,
          tab: session.tab || session.id,
          tanggal,
          kategori,
          jenis,
          metode,
          nominal,
          catatan,
        };

        saveUserDailyLocal(entry);
        const res = await kirimKeSpreadsheet(entry);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("userFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200";
            box.textContent = `Transaksi Rp ${nominal.toLocaleString("id-ID")} tersimpan! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }
  }, 30);
}
