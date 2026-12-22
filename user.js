// user.js — Entitas User (My Daily Calculated / CostWise)
// 100% terhubung ke Google Spreadsheet (tab Master_Users & 20 tab user)

const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbwE1dkhwfMimQfbnZJycK0JIYz-DDZHPCInI5cpdvKflkrhoSDr8zVMPPRO8yLd8Umn/exec";

// Mengambil daftar 20 akun LANGSUNG dari tab Master_Users di Google Spreadsheet
async function fetchMasterUsersFromSheet() {
  try {
    const res = await fetch(GAS_WEBAPP_URL);
    if (!res.ok) throw new Error("Gagal terhubung ke Spreadsheet");
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error("Error fetch Master_Users:", err);
    return [];
  }
}

// Statistical Engine (Median sesuai PDF SIM Kelompok 1)
const STAT_BATAS_PEMASUKAN = 3;
const STAT_BATAS_PENGELOLAAN = 11;

const ATURAN_REKOMENDASI = {
  "Keuangan Terencana": {
    judul: "Pertahankan kebiasaan pengelolaan keuangan",
    warna: "emerald",
    saran: [
      "Konsistensi mencatat anggaran dan kontrol diri sudah berada di atas median kelas.",
      "Alokasikan minimal 20% dari sisa pemasukan bulanan ke tabungan atau dana darurat.",
      "Gunakan evaluasi mingguan agar tren pengeluaran minggu ke-3 dan ke-4 tetap stabil.",
    ],
  },
  "Pengelolaan Mandiri": {
    judul: "Pertahankan pengelolaan dan sesuaikan anggaran",
    warna: "blue",
    saran: [
      "Meskipun pemasukan di bawah median (< Rp1.000.000), disiplin keuanganmu sangat baik.",
      "Prioritaskan pos Makan & Minum serta Akademik sebelum pengeluaran gaya hidup.",
      "Pertimbangkan penghasilan tambahan ringan (freelance/paruh waktu) jika memungkinkan.",
    ],
  },
  "Perlu Perencanaan": {
    judul: "Tingkatkan perencanaan dan pengendalian pengeluaran",
    warna: "amber",
    saran: [
      "Pemasukan sudah cukup tinggi, tetapi skor pengelolaan masih di bawah median (≤ 10).",
      "Terapkan aturan 50/30/20: 50% kebutuhan pokok, 30% gaya hidup, 20% tabungan.",
      "Tunggu 24 jam sebelum membeli barang di luar rencana (kontrol impulsif).",
    ],
  },
  "Perlu Pendampingan": {
    judul: "Perbaiki pengelolaan dan prioritaskan kebutuhan",
    warna: "rose",
    saran: ["Kedua indikator masih di bawah median. Fokuskan uang pada kebutuhan primer.", "Catat setiap pengeluaran selama 4 minggu untuk menemukan kebocoran terbesar.", "Tetapkan batas harian (daily cap) untuk Makan & Minum."],
  },
};

function klasifikasiKuadran(skorPemasukan, skorPengelolaan) {
  if (skorPemasukan >= STAT_BATAS_PEMASUKAN && skorPengelolaan >= STAT_BATAS_PENGELOLAAN) return "Keuangan Terencana";
  if (skorPemasukan < STAT_BATAS_PEMASUKAN && skorPengelolaan >= STAT_BATAS_PENGELOLAAN) return "Pengelolaan Mandiri";
  if (skorPemasukan >= STAT_BATAS_PEMASUKAN && skorPengelolaan < STAT_BATAS_PENGELOLAAN) return "Perlu Perencanaan";
  return "Perlu Pendampingan";
}

function kategoriSkorPengelolaan(skor) {
  if (skor >= 12) return "Tinggi";
  if (skor >= 8) return "Sedang";
  return "Rendah";
}

function getUserEntries(userId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_DATA) || "[]");
  return all.filter((e) => e.userId === userId).sort((a, b) => a.minggu - b.minggu);
}

function saveUserEntryLocal(entry) {
  let all = JSON.parse(localStorage.getItem(STORAGE_KEY_DATA) || "[]");
  const idx = all.findIndex((e) => e.userId === entry.userId && Number(e.minggu) === Number(entry.minggu));
  if (idx >= 0) all[idx] = entry;
  else all.push(entry);
  localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(all));
}

async function kirimKeSpreadsheet(payload) {
  try {
    await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { status: "ok", message: "Data berhasil dikirim ke Google Spreadsheet!" };
  } catch (err) {
    return { status: "error", message: "Gagal kirim: " + err.message };
  }
}

let userTrendChart = null;
let userQuadrantChart = null;

function renderUserCharts(entries, avgPemasukan, avgPengelolaan) {
  const ctxTrend = document.getElementById("userTrendChart");
  if (ctxTrend) {
    if (userTrendChart) userTrendChart.destroy();
    const labels = [1, 2, 3, 4].map((m) => "Minggu " + m);
    const dataSkor = [1, 2, 3, 4].map((m) => {
      const f = entries.find((e) => Number(e.minggu) === m);
      return f ? Number(f.skorPengelolaan ?? Number(f.p1 ?? f.perencanaanAnggaran) + Number(f.p2 ?? f.pengendalianPengeluaran) + Number(f.p3 ?? f.kebiasaanMenabung)) : null;
    });
    const dataPengeluaran = [1, 2, 3, 4].map((m) => {
      const f = entries.find((e) => Number(e.minggu) === m);
      return f ? Number(f.nominal || 0) : null;
    });

    userTrendChart = new Chart(ctxTrend, {
      type: "line",
      data: {
        labels,
        datasets: [
          { label: "Skor Pengelolaan (3-15)", data: dataSkor, borderColor: "#0d9488", backgroundColor: "rgba(13,148,136,0.12)", tension: 0.35, fill: true, yAxisID: "y" },
          { label: "Total Pengeluaran (Rp)", data: dataPengeluaran, borderColor: "#f59e0b", backgroundColor: "rgba(245,158,11,0.1)", tension: 0.35, yAxisID: "y1" },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { type: "linear", position: "left", min: 0, max: 16 },
          y1: { type: "linear", position: "right", grid: { drawOnChartArea: false } },
        },
      },
    });
  }

  const ctxQuad = document.getElementById("userQuadrantChart");
  if (ctxQuad) {
    if (userQuadrantChart) userQuadrantChart.destroy();
    userQuadrantChart = new Chart(ctxQuad, {
      type: "scatter",
      data: {
        datasets: [
          { label: "Posisi Kamu", data: [{ x: avgPemasukan, y: avgPengelolaan }], backgroundColor: "#0d9488", pointRadius: 9 },
          {
            label: "Median Pemasukan (3)",
            data: [
              { x: STAT_BATAS_PEMASUKAN, y: 0 },
              { x: STAT_BATAS_PEMASUKAN, y: 16 },
            ],
            type: "line",
            borderColor: "#64748b",
            borderDash: [6, 6],
            pointRadius: 0,
          },
          {
            label: "Median Pengelolaan (11)",
            data: [
              { x: 1, y: STAT_BATAS_PENGELOLAAN },
              { x: 4, y: STAT_BATAS_PENGELOLAAN },
            ],
            type: "line",
            borderColor: "#64748b",
            borderDash: [6, 6],
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { min: 0.5, max: 4.5, title: { display: true, text: "Skor Pemasukan (1-4)" } },
          y: { min: 2, max: 16, title: { display: true, text: "Skor Pengelolaan (3-15)" } },
        },
      },
    });
  }
}

function renderUserDashboard(session) {
  const entries = getUserEntries(session.id);
  const count = entries.length;
  const avgPemasukan = count ? entries.reduce((s, e) => s + Number(e.pemasukan ?? e.skorPemasukan ?? 0), 0) / count : 0;
  const avgPengelolaan = count ? entries.reduce((s, e) => s + Number(e.skorPengelolaan ?? Number(e.p1 || 0) + Number(e.p2 || 0) + Number(e.p3 || 0)), 0) / count : 0;
  const totalNominal = entries.reduce((s, e) => s + Number(e.nominal || 0), 0);

  const kuadran = count ? klasifikasiKuadran(avgPemasukan, avgPengelolaan) : "Belum Ada Data";
  const katPengelolaan = count ? kategoriSkorPengelolaan(avgPengelolaan) : "-";
  const rek = ATURAN_REKOMENDASI[kuadran] || {
    judul: "Silakan isi minimal 1 minggu data pengeluaran",
    warna: "slate",
    saran: ["Pilih minggu 1-4 pada formulir untuk melihat analisis statistik pribadimu."],
  };

  const badgeColors = {
    emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
    blue: "bg-blue-100 text-blue-800 border-blue-200",
    amber: "bg-amber-100 text-amber-800 border-amber-200",
    rose: "bg-rose-100 text-rose-800 border-rose-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const rowsHtml = [1, 2, 3, 4]
    .map((m) => {
      const e = entries.find((x) => Number(x.minggu) === m);
      if (!e) return `<tr class="border-t border-slate-100 text-slate-400"><td class="py-2 px-3 font-medium">Minggu ${m}</td><td class="py-2 px-3" colspan="5">Belum diisi</td></tr>`;
      const skor = Number(e.skorPengelolaan ?? Number(e.p1 || 0) + Number(e.p2 || 0) + Number(e.p3 || 0));
      const pmsk = e.pemasukan ?? e.skorPemasukan;
      return `
      <tr class="border-t border-slate-100 hover:bg-slate-50">
        <td class="py-2 px-3 font-semibold text-slate-800">Minggu ${m}</td>
        <td class="py-2 px-3">${PEMASUKAN_LABEL[pmsk] || pmsk}</td>
        <td class="py-2 px-3">${e.kategori || e.kategoriPengeluaran}</td>
        <td class="py-2 px-3 font-medium">Rp ${Number(e.nominal || 0).toLocaleString("id-ID")}</td>
        <td class="py-2 px-3 font-semibold text-teal-700">${skor} / 15</td>
        <td class="py-2 px-3 text-xs">${kategoriSkorPengelolaan(skor)}</td>
      </tr>`;
    })
    .join("");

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
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Minggu Terisi</p><p class="text-2xl font-bold mt-1">${count} / 4</p></div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Total Pengeluaran</p><p class="text-2xl font-bold text-teal-700 mt-1">Rp ${totalNominal.toLocaleString("id-ID")}</p></div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Rata-rata Skor</p><p class="text-2xl font-bold mt-1">${avgPengelolaan.toFixed(1)} (${katPengelolaan})</p></div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Kuadran</p><span class="inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold border ${badgeColors[rek.warna]}">${kuadran}</span></div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200">
            <h2 class="text-lg font-bold mb-3">Input Pengeluaran 4 Minggu</h2>
            <div id="userFormMsg" class="hidden mb-3 p-3 rounded-xl text-xs font-medium"></div>
            <form id="userExpenseForm" class="space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div><label class="text-xs font-semibold">Minggu</label><select id="uMinggu" class="w-full p-2 text-sm border rounded-lg"><option value="1">Minggu 1</option><option value="2">Minggu 2</option><option value="3">Minggu 3</option><option value="4">Minggu 4</option></select></div>
                <div><label class="text-xs font-semibold">Tempat Tinggal</label><select id="uTempat" class="w-full p-2 text-sm border rounded-lg">${TEMPAT_LIST.map((t) => `<option value="${t}">${t}</option>`).join("")}</select></div>
              </div>
              <div><label class="text-xs font-semibold">Estimasi Pemasukan</label><select id="uPemasukan" class="w-full p-2 text-sm border rounded-lg"><option value="1">1 — &lt; Rp500.000</option><option value="2">2 — Rp500.000 - Rp1.000.000</option><option value="3" selected>3 — Rp1.000.000 - Rp1.500.000</option><option value="4">4 — &gt; Rp1.500.000</option></select></div>
              <div class="grid grid-cols-2 gap-3">
                <div><label class="text-xs font-semibold">Kategori Terbesar</label><select id="uKategori" class="w-full p-2 text-sm border rounded-lg">${KATEGORI_LIST.map((k) => `<option value="${k}">${k}</option>`).join("")}</select></div>
                <div><label class="text-xs font-semibold">Nominal (Rp)</label><input id="uNominal" type="number" min="0" required class="w-full p-2 text-sm border rounded-lg" placeholder="250000" /></div>
              </div>
              <div class="grid grid-cols-3 gap-2 pt-2 border-t">
                <div><label class="text-[11px] font-semibold">P1 Anggaran (1-5)</label><input id="uP1" type="number" min="1" max="5" value="3" required class="w-full p-2 text-sm border rounded-lg" /></div>
                <div><label class="text-[11px] font-semibold">P2 Kontrol (1-5)</label><input id="uP2" type="number" min="1" max="5" value="3" required class="w-full p-2 text-sm border rounded-lg" /></div>
                <div><label class="text-[11px] font-semibold">P3 Tabung (1-5)</label><input id="uP3" type="number" min="1" max="5" value="3" required class="w-full p-2 text-sm border rounded-lg" /></div>
              </div>
              <button type="submit" id="btnSubmitUser" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm">Simpan Data Minggu Ini</button>
            </form>
          </div>

          <div class="lg:col-span-7 space-y-4">
            <div class="bg-white p-6 rounded-2xl border border-slate-200">
              <h2 class="text-lg font-bold mb-2">Rekomendasi: ${rek.judul}</h2>
              <ul class="list-disc pl-5 text-sm text-slate-700 space-y-1">${rek.saran.map((s) => `<li>${s}</li>`).join("")}</ul>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="bg-white p-4 rounded-2xl border border-slate-200"><h3 class="text-sm font-bold mb-2">Tren 4 Minggu</h3><div class="h-48"><canvas id="userTrendChart"></canvas></div></div>
              <div class="bg-white p-4 rounded-2xl border border-slate-200"><h3 class="text-sm font-bold mb-2">Posisi Kuadran</h3><div class="h-48"><canvas id="userQuadrantChart"></canvas></div></div>
            </div>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 overflow-x-auto">
          <h2 class="text-lg font-bold mb-3">Riwayat Input 4 Minggu</h2>
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr><th class="py-2 px-3">Minggu</th><th class="py-2 px-3">Pemasukan</th><th class="py-2 px-3">Kategori</th><th class="py-2 px-3">Nominal</th><th class="py-2 px-3">Skor</th><th class="py-2 px-3">Kategori</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </main>
    </div>
  `;

  setTimeout(() => {
    renderUserCharts(entries, avgPemasukan, avgPengelolaan);
    const form = document.getElementById("userExpenseForm");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnSubmitUser");
        btn.disabled = true;
        btn.textContent = "Menyimpan...";

        const minggu = Number(document.getElementById("uMinggu").value);
        const tempat = document.getElementById("uTempat").value;
        const pemasukan = Number(document.getElementById("uPemasukan").value);
        const kategori = document.getElementById("uKategori").value;
        const nominal = Number(document.getElementById("uNominal").value);
        const p1 = Number(document.getElementById("uP1").value);
        const p2 = Number(document.getElementById("uP2").value);
        const p3 = Number(document.getElementById("uP3").value);
        const skorPengelolaan = p1 + p2 + p3;
        const kuadranHasil = klasifikasiKuadran(pemasukan, skorPengelolaan);

        const entry = {
          timestamp: new Date().toISOString(),
          userId: session.id,
          nama: session.nama,
          tab: session.tab || session.id,
          minggu,
          tempat,
          pemasukan,
          kategori,
          nominal,
          p1,
          p2,
          p3,
          skorPengelolaan,
          kategoriPengelolaan: kategoriSkorPengelolaan(skorPengelolaan),
          kuadran: kuadranHasil,
          rekomendasi: ATURAN_REKOMENDASI[kuadranHasil].judul,
        };

        saveUserEntryLocal(entry);
        const res = await kirimKeSpreadsheet(entry);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("userFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200";
            box.textContent = `Minggu ${minggu} tersimpan! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }
  }, 30);
}
