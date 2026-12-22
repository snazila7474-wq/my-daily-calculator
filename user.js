// user.js — Entitas User (My Daily Calculated)
// Fitur: Status & Kondisi Keuangan (Updateable dari Book1.xlsx) + Pencatatan Harian 30 Hari + Sync Spreadsheet

const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzPeYz3aTn_inTlpNcT9RlVp3rNQEEUvimX8fTOCGvfu80GXc21_B1KJFcBNIeth2WK/exec";

async function fetchMasterUsersFromSheet() {
  const res = await fetch(GAS_WEBAPP_URL, { redirect: "follow" });
  if (!res.ok) throw new Error("HTTP " + res.status + " dari Apps Script");
  const text = await res.text();
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error("Format data bukan JSON array");
  return data;
}

const KATEGORI_HARIAN = ["Makan dan Minum", "Transportasi", "Kebutuhan Kost / Rumah", "Akademik", "Gaya Hidup", "Belanja Online / Lainnya"];

const METODE_BAYAR = ["Cash / Tunai", "QRIS / E-Wallet", "Transfer Bank"];
const JENIS_KEBUTUHAN = ["Primer (Wajib)", "Sekunder / Gaya Hidup"];

// Opsi Status & Kondisi Keuangan (sesuai kolom Book1.xlsx)
const OPSI_PEMASUKAN = ["< Rp 500.000", "Rp 500.000 - 1.000.000", ">Rp 1.000.000", "Rp 1.000.000 - 1.500.000", "> Rp 1.500.000"];

const OPSI_SKALA_ANGGARAN = ["Selalu", "Sering", "Setuju", "Terkadang", "Kurang setuju", "Tidak setuju"];
const OPSI_SKALA_KONTROL = ["Sangat setuju", "Setuju", "Kurang setuju", "Tidak setuju"];
const OPSI_SKALA_TABUNG = ["Selalu", "Sering", "Terkadang", "Jarang", "Tidak Pernah"];

const STORAGE_KEY_DAILY = "mdc_daily_30_entries";
const STORAGE_KEY_STATUS = "mdc_user_condition_status";

function getUserCondition(userId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_STATUS) || "{}");
  return (
    all[userId] || {
      tempatTinggal: "Kost",
      pemasukan: "Rp 1.000.000 - 1.500.000",
      kategoriTerbesar: "Makan dan Minum",
      anggaran: "Kurang setuju",
      kontrol: "Setuju",
      tabung: "Jarang",
      updatedAt: "-",
    }
  );
}

function saveUserConditionLocal(userId, cond) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_STATUS) || "{}");
  all[userId] = cond;
  localStorage.setItem(STORAGE_KEY_STATUS, JSON.stringify(all));
}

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

// Hitung skor kondisi dari jawaban kualitatif (skala 1-5 per aspek -> total 3-15)
function skorDariJawaban(val) {
  const map = {
    "Sangat setuju": 5,
    Selalu: 5,
    Setuju: 4,
    Sering: 4,
    Terkadang: 3,
    "Kurang setuju": 2,
    Jarang: 2,
    "Tidak setuju": 1,
    "Tidak Pernah": 1,
  };
  return map[val] || 3;
}

function evaluasiStatusKondisi(cond) {
  const s1 = skorDariJawaban(cond.anggaran);
  const s2 = skorDariJawaban(cond.kontrol);
  const s3 = skorDariJawaban(cond.tabung);
  const total = s1 + s2 + s3;

  if (total >= 12) return { label: "Sangat Baik / Terencana", warna: "emerald", skor: total };
  if (total >= 8) return { label: "Cukup / Perlu Konsistensi", warna: "amber", skor: total };
  return { label: "Perlu Perbaikan Segera", warna: "rose", skor: total };
}

// Statistical Engine (30 Hari)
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
      pengeluaranPerHari: {},
      perKategori: {},
    };
  }
  const perHari = {};
  const perKategori = {};
  let totalPrimer = 0,
    totalGayaHidup = 0,
    totalPengeluaran = 0;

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

  return {
    hariTerisi,
    totalPengeluaran,
    rataHarian,
    medianHarian,
    modusKategori,
    persenPrimer,
    persenGayaHidup: 100 - persenPrimer,
    pengeluaranPerHari: perHari,
    perKategori,
  };
}

let userDailyChart = null;
let userCatChart = null;

function renderUserCharts(stat) {
  const ctxDaily = document.getElementById("userDailyChart");
  if (ctxDaily) {
    if (userDailyChart) userDailyChart.destroy();
    const dates = Object.keys(stat.pengeluaranPerHari).sort();
    userDailyChart = new Chart(ctxDaily, {
      type: "line",
      data: {
        labels: dates.map((d) => d.slice(5)),
        datasets: [
          {
            label: "Pengeluaran Harian (Rp)",
            data: dates.map((d) => stat.pengeluaranPerHari[d]),
            borderColor: "#0d9488",
            backgroundColor: "rgba(13,148,136,0.12)",
            tension: 0.3,
            fill: true,
          },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } },
    });
  }
  const ctxCat = document.getElementById("userCatChart");
  if (ctxCat) {
    if (userCatChart) userCatChart.destroy();
    userCatChart = new Chart(ctxCat, {
      type: "doughnut",
      data: {
        labels: Object.keys(stat.perKategori || {}),
        datasets: [{ data: Object.values(stat.perKategori || {}), backgroundColor: ["#0d9488", "#0284c7", "#f59e0b", "#6366f1", "#f43f5e", "#64748b"] }],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  }
}

function renderUserDashboard(session) {
  const cond = getUserCondition(session.id);
  const evalCond = evaluasiStatusKondisi(cond);
  const entries = getUserDailyEntries(session.id);
  const stat = hitungStatistik(entries);
  const today = new Date().toISOString().split("T")[0];

  const badgeColors = {
    emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
    amber: "bg-amber-100 text-amber-800 border-amber-200",
    rose: "bg-rose-100 text-rose-800 border-rose-200",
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
    : `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada transaksi harian. Mulai isi di formulir pencatatan.</td></tr>`;

  document.getElementById("app").innerHTML = `
    <div class="min-h-screen bg-slate-50 text-slate-800">
      <header class="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 class="font-bold text-slate-900">My Daily Calculated — Dashboard Mahasiswa</h1>
            <p class="text-xs text-slate-500">Login: <b>${session.nama}</b> (Tab Spreadsheet: ${session.tab || session.id})</p>
          </div>
          <button onclick="logout()" class="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium">Logout</button>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-6 py-6 space-y-6">
        <!-- RINGKASAN ATAS -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Status Kondisi</p>
            <span class="inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold border ${badgeColors[evalCond.warna]}">${evalCond.label}</span>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Progres 30 Hari</p>
            <p class="text-2xl font-bold mt-1">${stat.hariTerisi} / 30 Hari</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Total Pengeluaran</p>
            <p class="text-2xl font-bold text-teal-700 mt-1">Rp ${Math.round(stat.totalPengeluaran).toLocaleString("id-ID")}</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200">
            <p class="text-xs text-slate-500 uppercase">Rata-rata / Hari</p>
            <p class="text-2xl font-bold mt-1">Rp ${Math.round(stat.rataHarian).toLocaleString("id-ID")}</p>
          </div>
        </div>

        <!-- BAGIAN UPDATE STATUS KONDISI (SESUAI BOOK1.XLSX) -->
        <div class="bg-white p-6 rounded-2xl border border-slate-200">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="text-lg font-bold text-slate-900">Status & Kondisi Keuangan Saya (Dapat Diperbarui)</h2>
              <p class="text-xs text-slate-500">Pembaruan terakhir: ${cond.updatedAt}</p>
            </div>
            <span class="text-xs font-semibold px-3 py-1 rounded-full border ${badgeColors[evalCond.warna]}">Skor Kondisi: ${evalCond.skor} / 15</span>
          </div>
          <div id="condMsg" class="hidden mb-3 p-3 rounded-xl text-xs font-medium"></div>
          <form id="userConditionForm" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label class="text-xs font-semibold block mb-1">Kategori pengeluaran paling besar setiap bulan</label>
              <select id="cKategori" class="w-full p-2 text-sm border rounded-lg">
                ${KATEGORI_HARIAN.map((k) => `<option value="${k}" ${cond.kategoriTerbesar === k ? "selected" : ""}>${k}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="text-xs font-semibold block mb-1">Saya menyusun batas anggaran & mencatat rutin</label>
              <select id="cAnggaran" class="w-full p-2 text-sm border rounded-lg">
                ${OPSI_SKALA_ANGGARAN.map((o) => `<option value="${o}" ${cond.anggaran === o ? "selected" : ""}>${o}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="text-xs font-semibold block mb-1">Mendahulukan kebutuhan pokok & tahan belanja impulsif</label>
              <select id="cKontrol" class="w-full p-2 text-sm border rounded-lg">
                ${OPSI_SKALA_KONTROL.map((o) => `<option value="${o}" ${cond.kontrol === o ? "selected" : ""}>${o}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="text-xs font-semibold block mb-1">Menyisihkan sebagian uang untuk tabungan / dana darurat</label>
              <select id="cTabung" class="w-full p-2 text-sm border rounded-lg">
                ${OPSI_SKALA_TABUNG.map((o) => `<option value="${o}" ${cond.tabung === o ? "selected" : ""}>${o}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="text-xs font-semibold block mb-1">Estimasi Pemasukan Bulanan</label>
              <select id="cPemasukan" class="w-full p-2 text-sm border rounded-lg">
                ${OPSI_PEMASUKAN.map((o) => `<option value="${o}" ${cond.pemasukan === o ? "selected" : ""}>${o}</option>`).join("")}
              </select>
            </div>
            <div class="flex items-end">
              <button type="submit" id="btnUpdateCond" class="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm">
                Update Status Kondisi
              </button>
            </div>
          </form>
        </div>

        <!-- PENCATATAN HARIAN 30 HARI & GRAFIK -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200">
            <h2 class="text-lg font-bold mb-3">Input Pengeluaran Harian (30 Hari)</h2>
            <div id="userFormMsg" class="hidden mb-3 p-3 rounded-xl text-xs font-medium"></div>
            <form id="userExpenseForm" class="space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div><label class="text-xs font-semibold">Tanggal</label><input id="uTanggal" type="date" value="${today}" required class="w-full p-2 text-sm border rounded-lg" /></div>
                <div><label class="text-xs font-semibold">Nominal (Rp)</label><input id="uNominal" type="number" min="1" required placeholder="25000" class="w-full p-2 text-sm border rounded-lg" /></div>
              </div>
              <div><label class="text-xs font-semibold">Kategori Pengeluaran</label><select id="uKategori" class="w-full p-2 text-sm border rounded-lg">${KATEGORI_HARIAN.map((k) => `<option value="${k}">${k}</option>`).join("")}</select></div>
              <div class="grid grid-cols-2 gap-3">
                <div><label class="text-xs font-semibold">Jenis Kebutuhan</label><select id="uJenis" class="w-full p-2 text-sm border rounded-lg">${JENIS_KEBUTUHAN.map((j) => `<option value="${j}">${j}</option>`).join("")}</select></div>
                <div><label class="text-xs font-semibold">Metode Bayar</label><select id="uMetode" class="w-full p-2 text-sm border rounded-lg">${METODE_BAYAR.map((m) => `<option value="${m}">${m}</option>`).join("")}</select></div>
              </div>
              <div><label class="text-xs font-semibold">Catatan (Opsional)</label><input id="uCatatan" type="text" placeholder="Contoh: Makan siang di kantin" class="w-full p-2 text-sm border rounded-lg" /></div>
              <button type="submit" id="btnSubmitUser" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm">Simpan Transaksi ke Spreadsheet</button>
            </form>
          </div>

          <div class="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-white p-4 rounded-2xl border border-slate-200"><h3 class="text-sm font-bold mb-2">Tren Pengeluaran Harian</h3><div class="h-56"><canvas id="userDailyChart"></canvas></div></div>
            <div class="bg-white p-4 rounded-2xl border border-slate-200"><h3 class="text-sm font-bold mb-2">Proporsi per Kategori</h3><div class="h-56"><canvas id="userCatChart"></canvas></div></div>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 overflow-x-auto">
          <h2 class="text-lg font-bold mb-3">Riwayat Transaksi Harian (30 Hari)</h2>
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr><th class="py-2 px-3">Tanggal</th><th class="py-2 px-3">Kategori</th><th class="py-2 px-3">Jenis</th><th class="py-2 px-3">Metode</th><th class="py-2 px-3">Nominal</th><th class="py-2 px-3">Catatan</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </main>
    </div>
  `;

  setTimeout(() => {
    renderUserCharts(stat);

    const condForm = document.getElementById("userConditionForm");
    if (condForm) {
      condForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnUpdateCond");
        btn.disabled = true;
        btn.textContent = "Menyimpan...";

        const newCond = {
          type: "STATUS_KONDISI",
          timestamp: new Date().toISOString(),
          userId: session.id,
          nama: session.nama,
          tab: session.tab || session.id,
          kategoriTerbesar: document.getElementById("cKategori").value,
          anggaran: document.getElementById("cAnggaran").value,
          kontrol: document.getElementById("cKontrol").value,
          tabung: document.getElementById("cTabung").value,
          pemasukan: document.getElementById("cPemasukan").value,
          updatedAt: new Date().toLocaleString("id-ID"),
        };

        saveUserConditionLocal(session.id, newCond);
        const res = await kirimKeSpreadsheet(newCond);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("condMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-indigo-50 text-indigo-800 border border-indigo-200";
            box.textContent = `Status kondisi berhasil diperbarui! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }

    const expForm = document.getElementById("userExpenseForm");
    if (expForm) {
      expForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnSubmitUser");
        btn.disabled = true;
        btn.textContent = "Mengirim...";

        const entry = {
          type: "TRANSAKSI_HARIAN",
          timestamp: new Date().toISOString(),
          userId: session.id,
          nama: session.nama,
          tab: session.tab || session.id,
          tanggal: document.getElementById("uTanggal").value,
          kategori: document.getElementById("uKategori").value,
          jenis: document.getElementById("uJenis").value,
          metode: document.getElementById("uMetode").value,
          nominal: Number(document.getElementById("uNominal").value),
          catatan: document.getElementById("uCatatan").value.trim(),
        };

        saveUserDailyLocal(entry);
        const res = await kirimKeSpreadsheet(entry);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("userFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200";
            box.textContent = `Transaksi Rp ${entry.nominal.toLocaleString("id-ID")} tersimpan! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }
  }, 30);
}
