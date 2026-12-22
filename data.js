// data.js — Dataset My Daily Calculated
// Minggu 1: Data Riil (DATA YANG DIPAKAI.xlsx, 20 user unik, anonim)
// Minggu 2–4: Data Rekayasa mengikuti pola dasar masing-masing user (total 80 entri)

const STORAGE_KEY_USERS = "costwise_users";
const STORAGE_KEY_DATA = "costwise_entries";

const KATEGORI_LIST = ["Makan dan Minum", "Gaya Hidup", "Transportasi", "Tempat Tinggal", "Akademik", "Kebutuhan Pribadi"];

const TEMPAT_LIST = ["Kost", "Rumah", "Asrama"];

const PEMASUKAN_LABEL = {
  1: "< Rp500.000",
  2: "Rp500.000 - Rp1.000.000",
  3: "Rp1.000.000 - Rp1.500.000",
  4: "> Rp1.500.000",
};

// Profil 20 User (diambil dari DATA YANG DIPAKAI.xlsx sebagai baseline Minggu 1)
const PROFIL_USERS = [
  { id: "U01", nama: "User 01", email: "user01@costwise.id", tempat: "Kost", pemasukan: 3, katW1: "Makan dan Minum", p1: 3, p2: 5, p3: 2 },
  { id: "U02", nama: "User 02", email: "user02@costwise.id", tempat: "Rumah", pemasukan: 3, katW1: "Gaya Hidup", p1: 2, p2: 4, p3: 2 },
  { id: "U03", nama: "User 03", email: "user03@costwise.id", tempat: "Kost", pemasukan: 3, katW1: "Makan dan Minum", p1: 2, p2: 2, p3: 1 },
  { id: "U04", nama: "User 04", email: "user04@costwise.id", tempat: "Kost", pemasukan: 2, katW1: "Akademik", p1: 5, p2: 4, p3: 5 },
  { id: "U05", nama: "User 05", email: "user05@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Makan dan Minum", p1: 4, p2: 4, p3: 3 },
  { id: "U06", nama: "User 06", email: "user06@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Gaya Hidup", p1: 5, p2: 5, p3: 5 },
  { id: "U07", nama: "User 07", email: "user07@costwise.id", tempat: "Kost", pemasukan: 2, katW1: "Makan dan Minum", p1: 3, p2: 4, p3: 3 },
  { id: "U08", nama: "User 08", email: "user08@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Tempat Tinggal", p1: 5, p2: 4, p3: 1 },
  { id: "U09", nama: "User 09", email: "user09@costwise.id", tempat: "Rumah", pemasukan: 4, katW1: "Makan dan Minum", p1: 5, p2: 5, p3: 5 },
  { id: "U10", nama: "User 10", email: "user10@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Gaya Hidup", p1: 3, p2: 4, p3: 4 },
  { id: "U11", nama: "User 11", email: "user11@costwise.id", tempat: "Rumah", pemasukan: 3, katW1: "Makan dan Minum", p1: 3, p2: 3, p3: 2 },
  { id: "U12", nama: "User 12", email: "user12@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Akademik", p1: 4, p2: 5, p3: 5 },
  { id: "U13", nama: "User 13", email: "user13@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Gaya Hidup", p1: 3, p2: 3, p3: 2 },
  { id: "U14", nama: "User 14", email: "user14@costwise.id", tempat: "Rumah", pemasukan: 4, katW1: "Makan dan Minum", p1: 4, p2: 3, p3: 4 },
  { id: "U15", nama: "User 15", email: "user15@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Gaya Hidup", p1: 5, p2: 5, p3: 5 },
  { id: "U16", nama: "User 16", email: "user16@costwise.id", tempat: "Rumah", pemasukan: 4, katW1: "Transportasi", p1: 3, p2: 4, p3: 3 },
  { id: "U17", nama: "User 17", email: "user17@costwise.id", tempat: "Kost", pemasukan: 4, katW1: "Makan dan Minum", p1: 5, p2: 4, p3: 3 },
  { id: "U18", nama: "User 18", email: "user18@costwise.id", tempat: "Kost", pemasukan: 2, katW1: "Tempat Tinggal", p1: 3, p2: 3, p3: 2 },
  { id: "U19", nama: "User 19", email: "user19@costwise.id", tempat: "Rumah", pemasukan: 4, katW1: "Makan dan Minum", p1: 4, p2: 3, p3: 4 },
  { id: "U20", nama: "User 20", email: "user20@costwise.id", tempat: "Rumah", pemasukan: 3, katW1: "Akademik", p1: 3, p2: 4, p3: 2 },
];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function buildDefaultData() {
  const users = [
    {
      id: "ADM01",
      nama: "Admin My Daily Calculated",
      email: "admin@costwise.id",
      password: "admin123",
      role: "admin",
    },
  ];

  const entries = [];

  PROFIL_USERS.forEach((u, idx) => {
    users.push({
      id: u.id,
      nama: u.nama,
      email: u.email,
      password: "user123",
      role: "user",
      tempatTinggal: u.tempat,
      skorPemasukan: u.pemasukan,
    });

    const totalW1 = u.p1 + u.p2 + u.p3;
    entries.push({
      entryId: `${u.id}-W1`,
      userId: u.id,
      namaUser: u.nama,
      minggu: 1,
      tempatTinggal: u.tempat,
      skorPemasukan: u.pemasukan,
      kategoriPengeluaran: u.katW1,
      perencanaanAnggaran: u.p1,
      pengendalianPengeluaran: u.p2,
      kebiasaanMenabung: u.p3,
      skorPengelolaan: totalW1,
      indeksPengelolaan: Number(((totalW1 / 15) * 100).toFixed(2)),
    });

    for (let minggu = 2; minggu <= 4; minggu++) {
      const d1 = ((idx + minggu) % 3) - 1;
      const d2 = ((idx * 2 + minggu) % 3) - 1;
      const d3 = ((idx + minggu * 2) % 3) - 1;

      const p1 = clamp(u.p1 + d1, 1, 5);
      const p2 = clamp(u.p2 + d2, 1, 5);
      const p3 = clamp(u.p3 + d3, 1, 5);
      const total = p1 + p2 + p3;

      let kat = u.katW1;
      if (minggu === 3 && idx % 4 === 0) {
        kat = u.katW1 === "Makan dan Minum" ? "Gaya Hidup" : "Makan dan Minum";
      }

      entries.push({
        entryId: `${u.id}-W${minggu}`,
        userId: u.id,
        namaUser: u.nama,
        minggu: minggu,
        tempatTinggal: u.tempat,
        skorPemasukan: u.pemasukan,
        kategoriPengeluaran: kat,
        perencanaanAnggaran: p1,
        pengendalianPengeluaran: p2,
        kebiasaanMenabung: p3,
        skorPengelolaan: total,
        indeksPengelolaan: Number(((total / 15) * 100).toFixed(2)),
      });
    }
  });

  return { users, entries };
}

function initCostWiseData() {
  if (!localStorage.getItem(STORAGE_KEY_USERS) || !localStorage.getItem(STORAGE_KEY_DATA)) {
    const { users, entries } = buildDefaultData();
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(entries));
  }
}

function resetCostWiseData() {
  const { users, entries } = buildDefaultData();
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(entries));
}

function getUsers() {
  initCostWiseData();
  return JSON.parse(localStorage.getItem(STORAGE_KEY_USERS) || "[]");
}

function getEntries() {
  initCostWiseData();
  return JSON.parse(localStorage.getItem(STORAGE_KEY_DATA) || "[]");
}

function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(entries));
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

initCostWiseData();
