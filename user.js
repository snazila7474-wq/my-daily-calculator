// user.js — Entitas User (My Daily Calculated)
// Bersih (tanpa data tes dummy) | 3 Tab: 1) Profil | 2) Pemasukan | 3) Pengeluaran & Kesimpulan

const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbyXsQPX7MsFSeSRo90JqW20tk6BerH6zgXhDD0I4kGvVw3JhAO-oCmdAM4iornwbZY/exec";

async function fetchMasterUsersFromSheet() {
  const res = await fetch(GAS_WEBAPP_URL, { redirect: "follow" });
  if (!res.ok) throw new Error("HTTP " + res.status + " dari Apps Script");
  const text = await res.text();
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error("Format data bukan JSON array");
  return data;
}

const KATEGORI_HARIAN = ["Makan dan Minum", "Transportasi", "Kebutuhan Kost / Rumah", "Akademik", "Gaya Hidup", "Belanja Online / Lainnya"];

const SUMBER_PEMASUKAN = ["Uang Saku Orang Tua", "Gaji / Freelance", "Beasiswa", "Hadiah / Pemberian", "Lainnya"];

const METODE_BAYAR = ["Cash / Tunai", "QRIS / E-Wallet", "Transfer Bank"];
const JENIS_KEBUTUHAN = ["Primer (Wajib)", "Sekunder / Gaya Hidup"];

const OPSI_TEMPAT = ["Kost", "Rumah", "Asrama", "Kontrakan"];
const OPSI_SUMBER_DANA = ["Orang Tua atau Wali", "Orang Tua atau Wali, Penghasilan Sendiri", "Beasiswa", "Penghasilan Sendiri"];
const OPSI_PEMASUKAN = ["< Rp 500.000", "Rp 500.000 - 1.000.000", ">Rp 1.000.000", "Rp 1.000.000 - 1.500.000", "> Rp 1.500.000"];

const MAP_BATAS_PEMASUKAN = {
  "< Rp 500.000": 500000,
  "Rp 500.000 - 1.000.000": 1000000,
  ">Rp 1.000.000": 1250000,
  "Rp 1.000.000 - 1.500.000": 1500000,
  "> Rp 1.500.000": 2000000,
};

const MIN_NOMINAL = 500;
const MAX_NOMINAL = 50000000;

// Versi v2 agar data tes lama otomatis bersih / mulai dari Rp 0
const STORAGE_KEY_DAILY = "mdc_daily_30_entries_v2";
const STORAGE_KEY_INCOME = "mdc_user_income_entries_v2";
const STORAGE_KEY_PROFIL = "mdc_user_profil_awal_v2";

// Bersihkan sisa key lama jika masih ada
localStorage.removeItem("mdc_daily_30_entries");
localStorage.removeItem("mdc_user_income_entries");
localStorage.removeItem("mdc_user_profil_awal");

let userActiveTab = "pengeluaran"; // 'profil' | 'pemasukan' | 'pengeluaran'

function getNowDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getNowTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function formatInputRupiah(el) {
  const digits = el.value.replace(/\D/g, "");
  el.value = digits ? Number(digits).toLocaleString("id-ID") : "";
}

function getUserProfil(userId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_PROFIL) || "{}");
  return (
    all[userId] || {
      tempatTinggal: "Kost",
      sumberDana: "Orang Tua atau Wali",
      pekerjaan: "Tidak Bekerja",
      pemasukan: "Rp 1.000.000 - 1.500.000",
      updatedAt: "-",
    }
  );
}

function saveUserProfilLocal(userId, profil) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_PROFIL) || "{}");
  all[userId] = profil;
  localStorage.setItem(STORAGE_KEY_PROFIL, JSON.stringify(all));
}

function getUserDailyEntries(userId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY) || "[]");
  return all.filter((e) => e.userId === userId).sort((a, b) => `${a.tanggal} ${a.jam || "00:00"}`.localeCompare(`${b.tanggal} ${b.jam || "00:00"}`));
}

function saveUserDailyLocal(entry) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY) || "[]");
  all.push(entry);
  localStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify(all));
}

function deleteUserDailyEntry(timestamp, userId) {
  if (!confirm("Hapus transaksi pengeluaran ini?")) return;
  let all = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY) || "[]");
  all = all.filter((e) => !(e.userId === userId && e.timestamp === timestamp));
  localStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify(all));
  renderUserDashboard(getSession());
}

function getUserIncomeEntries(userId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_INCOME) || "[]");
  return all.filter((e) => e.userId === userId).sort((a, b) => `${a.tanggal} ${a.jam || "00:00"}`.localeCompare(`${b.tanggal} ${b.jam || "00:00"}`));
}

function saveUserIncomeLocal(entry) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY_INCOME) || "[]");
  all.push(entry);
  localStorage.setItem(STORAGE_KEY_INCOME, JSON.stringify(all));
}

function deleteUserIncomeEntry(timestamp, userId) {
  if (!confirm("Hapus data pemasukan ini?")) return;
  let all = JSON.parse(localStorage.getItem(STORAGE_KEY_INCOME) || "[]");
  all = all.filter((e) => !(e.userId === userId && e.timestamp === timestamp));
  localStorage.setItem(STORAGE_KEY_INCOME, JSON.stringify(all));
  renderUserDashboard(getSession());
}

async function kirimKeSpreadsheet(payload) {
  try {
    await fetch(GAS_WEBAPP_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { status: "ok", message: "Tersinkron ke Google Spreadsheet!" };
  } catch (err) {
    return { status: "error", message: "Gagal kirim: " + err.message };
  }
}

// ==========================================
// STATISTICAL ENGINE AKURAT (MEAN, MEDIAN, SD, IQR OUTLIER)
// ==========================================
function hitungPercentile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  const idx = (sortedArr.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sortedArr[lo] + (sortedArr[hi] - sortedArr[lo]) * (idx - lo);
}

function hitungStatistik(entries) {
  const validEntries = entries.filter((e) => Number.isFinite(Number(e.nominal)) && Number(e.nominal) > 0);
  if (!validEntries.length) {
    return {
      hariTerisi: 0,
      totalTransaksi: 0,
      totalPengeluaran: 0,
      rataHarian: 0,
      medianHarian: 0,
      sdHarian: 0,
      outlierCount: 0,
      kategoriTerbesar: "-",
      nominalTerbesar: 0,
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

  validEntries.forEach((e) => {
    const nom = Number(e.nominal);
    totalPengeluaran += nom;
    perHari[e.tanggal] = (perHari[e.tanggal] || 0) + nom;
    perKategori[e.kategori] = (perKategori[e.kategori] || 0) + nom;
    if (e.jenis === "Primer (Wajib)") totalPrimer += nom;
    else totalGayaHidup += nom;
  });

  const harianVals = Object.values(perHari).sort((a, b) => a - b);
  const hariTerisi = harianVals.length;
  const rataHarian = totalPengeluaran / hariTerisi;
  const medianHarian = hitungPercentile(harianVals, 0.5);

  let sdHarian = 0;
  if (hariTerisi > 1) {
    const variance = harianVals.reduce((s, v) => s + Math.pow(v - rataHarian, 2), 0) / (hariTerisi - 1);
    sdHarian = Math.sqrt(variance);
  }

  let outlierCount = 0;
  if (hariTerisi >= 4) {
    const q1 = hitungPercentile(harianVals, 0.25);
    const q3 = hitungPercentile(harianVals, 0.75);
    const upperFence = q3 + 1.5 * (q3 - q1);
    outlierCount = harianVals.filter((v) => v > upperFence).length;
  }

  const sortedKat = Object.keys(perKategori).sort((a, b) => perKategori[b] - perKategori[a]);
  const kategoriTerbesar = sortedKat[0] || "-";
  const nominalTerbesar = perKategori[kategoriTerbesar] || 0;
  const persenPrimer = totalPengeluaran > 0 ? Math.round((totalPrimer / totalPengeluaran) * 100) : 0;

  return {
    hariTerisi,
    totalTransaksi: validEntries.length,
    totalPengeluaran,
    rataHarian,
    medianHarian,
    sdHarian,
    outlierCount,
    kategoriTerbesar,
    nominalTerbesar,
    persenPrimer,
    persenGayaHidup: 100 - persenPrimer,
    pengeluaranPerHari: perHari,
    perKategori,
  };
}

function buatKesimpulanOtomatis(stat, totalPemasukanAktual, profil) {
  if (stat.hariTerisi === 0) {
    return {
      kendalaUtama: "Belum ada transaksi pengeluaran tercatat",
      kategoriTerbesar: "-",
      warna: "slate",
      keputusan: ["Catat pengeluaran harianmu agar sistem bisa menghitung statistik dan memberi rekomendasi.", "Jangan lupa catat uang masuk di tab '2. Pemasukan' agar saldo terhitung akurat."],
    };
  }

  const patokanPemasukan = totalPemasukanAktual > 0 ? totalPemasukanAktual : MAP_BATAS_PEMASUKAN[profil.pemasukan] || 1500000;
  const batasHarianIdeal = Math.round(patokanPemasukan / 30);
  const rasioTerpakai = Math.round((stat.totalPengeluaran / patokanPemasukan) * 100);

  let kendalaUtama = "Pengelolaan sehat — pengeluaran terkendali";
  let warna = "emerald";
  const keputusan = [];

  if (totalPemasukanAktual > 0 && stat.totalPengeluaran > totalPemasukanAktual) {
    kendalaUtama = "Defisit — pengeluaran melebihi total pemasukan tercatat";
    warna = "rose";
    keputusan.push(`Total pengeluaran (Rp ${Math.round(stat.totalPengeluaran).toLocaleString("id-ID")}) sudah melampaui pemasukan (Rp ${Math.round(totalPemasukanAktual).toLocaleString("id-ID")}).`);
    keputusan.push(`Segera tahan pengeluaran pada kategori "${stat.kategoriTerbesar}".`);
  } else if (stat.persenGayaHidup >= 40) {
    kendalaUtama = "Sulit menahan pengeluaran tidak terencana / gaya hidup";
    warna = "rose";
    keputusan.push(`Porsi sekunder/gaya hidup mencapai ${stat.persenGayaHidup}% (batas sehat ≤ 30%).`);
    keputusan.push(`Evaluasi kategori "${stat.kategoriTerbesar}" dan batasi harian di sekitar Rp ${batasHarianIdeal.toLocaleString("id-ID")}/hari.`);
  } else if (rasioTerpakai >= 85 && stat.hariTerisi <= 25) {
    kendalaUtama = "Laju pengeluaran terlalu cepat dibanding pemasukan";
    warna = "amber";
    keputusan.push(`Pengeluaran sudah menyerap ${rasioTerpakai}% dari ${totalPemasukanAktual > 0 ? "total pemasukan aktual" : "estimasi bulanan"}.`);
  } else if (stat.outlierCount > 0) {
    kendalaUtama = "Pengeluaran harian fluktuatif (ada lonjakan ekstrem)";
    warna = "amber";
    keputusan.push(`Terdeteksi ${stat.outlierCount} hari outlier. Gunakan Median (Rp ${Math.round(stat.medianHarian).toLocaleString("id-ID")}/hari) sebagai acuan.`);
  } else {
    keputusan.push(`Proporsi kebutuhan primer baik (${stat.persenPrimer}%).`);
    keputusan.push(`Median harianmu Rp ${Math.round(stat.medianHarian).toLocaleString("id-ID")}/hari (batas ideal Rp ${batasHarianIdeal.toLocaleString("id-ID")}/hari).`);
  }

  return {
    kendalaUtama,
    kategoriTerbesar: `${stat.kategoriTerbesar} (Rp ${Math.round(stat.nominalTerbesar).toLocaleString("id-ID")})`,
    warna,
    keputusan,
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
            label: "Total Pengeluaran per Hari (Rp)",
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

function switchUserTab(tab) {
  userActiveTab = tab;
  renderUserDashboard(getSession());
}

function renderUserDashboard(session) {
  const profil = getUserProfil(session.id);
  const expEntries = getUserDailyEntries(session.id);
  const incEntries = getUserIncomeEntries(session.id);
  const totalPemasukan = incEntries.reduce((s, e) => s + Number(e.nominal || 0), 0);
  const stat = hitungStatistik(expEntries);
  const saldo = totalPemasukan - stat.totalPengeluaran;
  const kesimpulan = buatKesimpulanOtomatis(stat, totalPemasukan, profil);
  const today = getNowDate();
  const nowTime = getNowTime();

  const badgeColors = {
    emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
    amber: "bg-amber-100 text-amber-800 border-amber-200",
    rose: "bg-rose-100 text-rose-800 border-rose-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const tabBtn = (id, label) => {
    const active = userActiveTab === id;
    return `<button onclick="switchUserTab('${id}')" class="px-4 py-2 rounded-xl text-sm font-semibold transition ${active ? "bg-teal-600 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"}">${label}</button>`;
  };

  let bodyHtml = "";

  if (userActiveTab === "profil") {
    bodyHtml = `
      <div class="bg-white p-6 rounded-2xl border border-slate-200 max-w-2xl">
        <h2 class="text-lg font-bold text-slate-900 mb-1">Profil & Kondisi Awal Keuangan</h2>
        <p class="text-xs text-slate-500 mb-4">Terakhir diperbarui: ${profil.updatedAt}</p>
        <div id="profilMsg" class="hidden mb-4 p-3 rounded-xl text-xs font-medium"></div>
        <form id="userProfilForm" class="space-y-4">
          <div><label class="text-xs font-semibold block mb-1">Kondisi Tempat Tinggal</label><select id="pTempat" class="w-full p-2.5 text-sm border rounded-lg">${OPSI_TEMPAT.map((o) => `<option value="${o}" ${profil.tempatTinggal === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
          <div><label class="text-xs font-semibold block mb-1">Sumber Dana Utama</label><select id="pSumber" class="w-full p-2.5 text-sm border rounded-lg">${OPSI_SUMBER_DANA.map((o) => `<option value="${o}" ${profil.sumberDana === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
          <div><label class="text-xs font-semibold block mb-1">Apakah Anda kuliah sambil bekerja? Jika ya, pekerjaan apa?</label><input id="pKerja" type="text" required value="${profil.pekerjaan}" class="w-full p-2.5 text-sm border rounded-lg" /></div>
          <div><label class="text-xs font-semibold block mb-1">Estimasi Pemasukan Bulanan</label><select id="pPemasukan" class="w-full p-2.5 text-sm border rounded-lg">${OPSI_PEMASUKAN.map((o) => `<option value="${o}" ${profil.pemasukan === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
          <button type="submit" id="btnSaveProfil" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm">Simpan & Update Profil ke Spreadsheet</button>
        </form>
      </div>
    `;
  } else if (userActiveTab === "pemasukan") {
    const incRows = incEntries.length
      ? [...incEntries]
          .reverse()
          .map(
            (e) => `
        <tr class="border-t border-slate-100 hover:bg-slate-50">
          <td class="py-2.5 px-3 font-medium whitespace-nowrap">${e.tanggal} <span class="text-xs text-slate-500 font-normal">${e.jam || "00:00"}</span></td>
          <td class="py-2.5 px-3">${e.sumber}</td>
          <td class="py-2.5 px-3 text-xs">${e.metode}</td>
          <td class="py-2.5 px-3 font-semibold text-emerald-700">+ Rp ${Number(e.nominal).toLocaleString("id-ID")}</td>
          <td class="py-2.5 px-3 text-xs text-slate-500">${e.catatan || "-"}</td>
          <td class="py-2.5 px-3 text-right"><button onclick="deleteUserIncomeEntry('${e.timestamp}', '${session.id}')" class="text-xs text-rose-600 hover:underline font-medium">Hapus</button></td>
        </tr>`,
          )
          .join("")
      : `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada pemasukan tercatat.</td></tr>`;

    bodyHtml = `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Total Pemasukan</p><p class="text-2xl font-bold text-emerald-700 mt-1">Rp ${Math.round(totalPemasukan).toLocaleString("id-ID")}</p></div>
        <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Total Pengeluaran</p><p class="text-2xl font-bold text-rose-600 mt-1">Rp ${Math.round(stat.totalPengeluaran).toLocaleString("id-ID")}</p></div>
        <div class="bg-white p-5 rounded-2xl border border-slate-200"><p class="text-xs text-slate-500 uppercase">Sisa Saldo Saat Ini</p><p class="text-2xl font-bold ${saldo < 0 ? "text-rose-600" : "text-teal-700"} mt-1">Rp ${Math.round(saldo).toLocaleString("id-ID")}</p></div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200">
          <h2 class="text-lg font-bold mb-1">Input Pemasukan (Uang Masuk)</h2>
          <p class="text-xs text-slate-500 mb-3">Catat setiap kali dikasih uang saku atau dapat penghasilan.</p>
          <div id="incomeFormMsg" class="hidden mb-3 p-3 rounded-xl text-xs font-medium"></div>
          <form id="userIncomeForm" class="space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div><label class="text-xs font-semibold">Tanggal</label><input id="iTanggal" type="date" value="${today}" required class="w-full p-2 text-sm border rounded-lg" /></div>
              <div><label class="text-xs font-semibold">Waktu</label><input id="iJam" type="time" value="${nowTime}" required class="w-full p-2 text-sm border rounded-lg" /></div>
            </div>
            <div><label class="text-xs font-semibold">Nominal (Rp)</label><input id="iNominal" type="text" inputmode="numeric" required placeholder="500.000" oninput="formatInputRupiah(this)" class="w-full p-2 text-sm border rounded-lg" /></div>
            <div><label class="text-xs font-semibold">Sumber Pemasukan</label><select id="iSumber" class="w-full p-2 text-sm border rounded-lg">${SUMBER_PEMASUKAN.map((s) => `<option value="${s}">${s}</option>`).join("")}</select></div>
            <div><label class="text-xs font-semibold">Diterima Melalui</label><select id="iMetode" class="w-full p-2 text-sm border rounded-lg">${METODE_BAYAR.map((m) => `<option value="${m}">${m}</option>`).join("")}</select></div>
            <div><label class="text-xs font-semibold">Catatan (Opsional)</label><input id="iCatatan" type="text" placeholder="Contoh: Transfer bulanan ortu" class="w-full p-2 text-sm border rounded-lg" /></div>
            <button type="submit" id="btnSubmitIncome" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm">Simpan Pemasukan ke Spreadsheet</button>
          </form>
        </div>

        <div class="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 overflow-x-auto">
          <h2 class="text-lg font-bold mb-3">Riwayat Pemasukan</h2>
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-600">
              <tr><th class="py-2 px-3">Waktu</th><th class="py-2 px-3">Sumber</th><th class="py-2 px-3">Metode</th><th class="py-2 px-3">Nominal</th><th class="py-2 px-3">Catatan</th><th class="py-2 px-3 text-right">Aksi</th></tr>
            </thead>
            <tbody>${incRows}</tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    const expRows = expEntries.length
      ? [...expEntries]
          .reverse()
          .map(
            (e) => `
        <tr class="border-t border-slate-100 hover:bg-slate-50">
          <td class="py-2.5 px-3 font-medium whitespace-nowrap">${e.tanggal} <span class="text-xs text-slate-500 font-normal">${e.jam || "00:00"}</span></td>
          <td class="py-2.5 px-3">${e.kategori}</td>
          <td class="py-2.5 px-3 text-xs">${e.jenis}</td>
          <td class="py-2.5 px-3 text-xs">${e.metode}</td>
          <td class="py-2.5 px-3 font-semibold text-teal-700">Rp ${Number(e.nominal).toLocaleString("id-ID")}</td>
          <td class="py-2.5 px-3 text-xs text-slate-500">${e.catatan || "-"}</td>
          <td class="py-2.5 px-3 text-right"><button onclick="deleteUserDailyEntry('${e.timestamp}', '${session.id}')" class="text-xs text-rose-600 hover:underline font-medium">Hapus</button></td>
        </tr>`,
          )
          .join("")
      : `<tr><td colspan="7" class="py-6 text-center text-slate-400">Belum ada transaksi harian.</td></tr>`;

    bodyHtml = `
      <div class="space-y-6">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="bg-white p-4 rounded-2xl border border-slate-200"><p class="text-[11px] text-slate-500 uppercase">Sisa Saldo</p><p class="text-xl font-bold ${saldo < 0 ? "text-rose-600" : "text-emerald-700"} mt-1">Rp ${Math.round(saldo).toLocaleString("id-ID")}</p></div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200"><p class="text-[11px] text-slate-500 uppercase">Total Pengeluaran</p><p class="text-xl font-bold text-teal-700 mt-1">Rp ${Math.round(stat.totalPengeluaran).toLocaleString("id-ID")}</p></div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200"><p class="text-[11px] text-slate-500 uppercase">Median Harian</p><p class="text-xl font-bold mt-1">Rp ${Math.round(stat.medianHarian).toLocaleString("id-ID")}</p></div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200"><p class="text-[11px] text-slate-500 uppercase">Progres 30 Hari</p><p class="text-xl font-bold mt-1">${stat.hariTerisi} / 30 Hari</p></div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200">
            <h2 class="text-lg font-bold mb-1">Input Pengeluaran Harian</h2>
            <p class="text-xs text-slate-500 mb-3">Bisa input berkali-kali dalam 1 hari.</p>
            <div id="userFormMsg" class="hidden mb-3 p-3 rounded-xl text-xs font-medium"></div>
            <form id="userExpenseForm" class="space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div><label class="text-xs font-semibold">Tanggal</label><input id="uTanggal" type="date" value="${today}" required class="w-full p-2 text-sm border rounded-lg" /></div>
                <div><label class="text-xs font-semibold">Waktu</label><input id="uJam" type="time" value="${nowTime}" required class="w-full p-2 text-sm border rounded-lg" /></div>
              </div>
              <div><label class="text-xs font-semibold">Nominal (Rp)</label><input id="uNominal" type="text" inputmode="numeric" required placeholder="25.000" oninput="formatInputRupiah(this)" class="w-full p-2 text-sm border rounded-lg" /></div>
              <div><label class="text-xs font-semibold">Kategori Pengeluaran</label><select id="uKategori" class="w-full p-2 text-sm border rounded-lg">${KATEGORI_HARIAN.map((k) => `<option value="${k}">${k}</option>`).join("")}</select></div>
              <div class="grid grid-cols-2 gap-3">
                <div><label class="text-xs font-semibold">Jenis Kebutuhan</label><select id="uJenis" class="w-full p-2 text-sm border rounded-lg">${JENIS_KEBUTUHAN.map((j) => `<option value="${j}">${j}</option>`).join("")}</select></div>
                <div><label class="text-xs font-semibold">Metode Bayar</label><select id="uMetode" class="w-full p-2 text-sm border rounded-lg">${METODE_BAYAR.map((m) => `<option value="${m}">${m}</option>`).join("")}</select></div>
              </div>
              <div><label class="text-xs font-semibold">Catatan (Opsional)</label><input id="uCatatan" type="text" placeholder="Contoh: Makan siang di kantin" class="w-full p-2 text-sm border rounded-lg" /></div>
              <button type="submit" id="btnSubmitUser" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm">Simpan Pengeluaran ke Spreadsheet</button>
            </form>
          </div>

          <div class="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 overflow-x-auto">
            <h2 class="text-lg font-bold mb-3">Riwayat Transaksi Harian (30 Hari)</h2>
            <table class="w-full text-sm text-left">
              <thead class="bg-slate-50 text-xs uppercase text-slate-600">
                <tr><th class="py-2 px-3">Waktu</th><th class="py-2 px-3">Kategori</th><th class="py-2 px-3">Jenis</th><th class="py-2 px-3">Metode</th><th class="py-2 px-3">Nominal</th><th class="py-2 px-3">Catatan</th><th class="py-2 px-3 text-right">Aksi</th></tr>
              </thead>
              <tbody>${expRows}</tbody>
            </table>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-white p-6 rounded-2xl border border-slate-200">
            <p class="text-xs font-semibold text-slate-500 uppercase mb-1">Kendala Utama (Berbasis Statistik)</p>
            <span class="inline-block mt-1 px-3 py-1.5 rounded-xl text-sm font-bold border ${badgeColors[kesimpulan.warna]}">${kesimpulan.kendalaUtama}</span>
          </div>
          <div class="bg-white p-6 rounded-2xl border border-slate-200">
            <p class="text-xs font-semibold text-slate-500 uppercase mb-1">Kategori Pengeluaran Terbesar</p>
            <p class="text-xl font-bold text-teal-700 mt-1">${kesimpulan.kategoriTerbesar}</p>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200">
          <h2 class="text-lg font-bold mb-2">Keputusan & Rekomendasi Pengelolaan</h2>
          <ul class="list-disc pl-5 text-sm text-slate-700 space-y-1.5">${kesimpulan.keputusan.map((s) => `<li>${s}</li>`).join("")}</ul>
          <div class="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <div>Mean (Rata-rata): <b>Rp ${Math.round(stat.rataHarian).toLocaleString("id-ID")}</b></div>
            <div>Standar Deviasi: <b>Rp ${Math.round(stat.sdHarian).toLocaleString("id-ID")}</b></div>
            <div>Outlier (IQR): <b>${stat.outlierCount} Hari</b></div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="bg-white p-4 rounded-2xl border border-slate-200"><h3 class="text-sm font-bold mb-2">Tren Pengeluaran Harian</h3><div class="h-56"><canvas id="userDailyChart"></canvas></div></div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200"><h3 class="text-sm font-bold mb-2">Proporsi per Kategori</h3><div class="h-56"><canvas id="userCatChart"></canvas></div></div>
        </div>
      </div>
    `;
  }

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
        <div class="flex flex-wrap gap-2">
          ${tabBtn("profil", "1. Profil & Kondisi Awal")}
          ${tabBtn("pemasukan", "2. Pemasukan")}
          ${tabBtn("pengeluaran", "3. Pengeluaran & Kesimpulan")}
        </div>
        ${bodyHtml}
      </main>
    </div>
  `;

  setTimeout(() => {
    if (userActiveTab === "pengeluaran") renderUserCharts(stat);

    const pForm = document.getElementById("userProfilForm");
    if (pForm) {
      pForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("btnSaveProfil");
        btn.disabled = true;
        btn.textContent = "Menyimpan...";
        const newProfil = {
          type: "PROFIL_AWAL",
          timestamp: new Date().toISOString(),
          userId: session.id,
          nama: session.nama,
          tab: session.tab || session.id,
          tempatTinggal: document.getElementById("pTempat").value,
          sumberDana: document.getElementById("pSumber").value,
          pekerjaan: document.getElementById("pKerja").value.trim(),
          pemasukan: document.getElementById("pPemasukan").value,
          updatedAt: new Date().toLocaleString("id-ID"),
        };
        saveUserProfilLocal(session.id, newProfil);
        const res = await kirimKeSpreadsheet(newProfil);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("profilMsg");
          if (box) {
            box.className = "mb-4 p-3 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200";
            box.textContent = `Profil berhasil diperbarui! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }

    const iForm = document.getElementById("userIncomeForm");
    if (iForm) {
      iForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nom = Number(document.getElementById("iNominal").value.replace(/\D/g, ""));
        if (!Number.isFinite(nom) || nom < MIN_NOMINAL || nom > MAX_NOMINAL) {
          const box = document.getElementById("incomeFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200";
            box.textContent = `Nominal tidak valid!`;
            box.classList.remove("hidden");
          }
          return;
        }
        const btn = document.getElementById("btnSubmitIncome");
        btn.disabled = true;
        btn.textContent = "Mengirim...";
        const entry = {
          type: "PEMASUKAN",
          timestamp: new Date().toISOString(),
          userId: session.id,
          nama: session.nama,
          tab: session.tab || session.id,
          tanggal: document.getElementById("iTanggal").value,
          jam: document.getElementById("iJam").value,
          sumber: document.getElementById("iSumber").value,
          metode: document.getElementById("iMetode").value,
          nominal: nom,
          catatan: document.getElementById("iCatatan").value.trim(),
        };
        saveUserIncomeLocal(entry);
        const res = await kirimKeSpreadsheet(entry);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("incomeFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200";
            box.textContent = `Pemasukan Rp ${nom.toLocaleString("id-ID")} tersimpan! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }

    const eForm = document.getElementById("userExpenseForm");
    if (eForm) {
      eForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nom = Number(document.getElementById("uNominal").value.replace(/\D/g, ""));
        if (!Number.isFinite(nom) || nom < MIN_NOMINAL || nom > MAX_NOMINAL) {
          const box = document.getElementById("userFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200";
            box.textContent = `Nominal tidak valid!`;
            box.classList.remove("hidden");
          }
          return;
        }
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
          jam: document.getElementById("uJam").value,
          kategori: document.getElementById("uKategori").value,
          jenis: document.getElementById("uJenis").value,
          metode: document.getElementById("uMetode").value,
          nominal: nom,
          catatan: document.getElementById("uCatatan").value.trim(),
        };
        saveUserDailyLocal(entry);
        const res = await kirimKeSpreadsheet(entry);
        renderUserDashboard(session);
        setTimeout(() => {
          const box = document.getElementById("userFormMsg");
          if (box) {
            box.className = "mb-3 p-3 rounded-xl text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200";
            box.textContent = `Pengeluaran Rp ${nom.toLocaleString("id-ID")} tersimpan! (${res.message})`;
            box.classList.remove("hidden");
          }
        }, 50);
      });
    }
  }, 30);
}
