/* ============================================================
   DapurAliza — Main App Logic
   Meal Prep, Stok, Belanja, Resep & AI Chef
   ============================================================ */

// ---------- CONSTANTS ----------
const STORAGE_KEY = 'dapuraliza_state_v1';
const PUB_CFG_KEY = 'dapuraliza_public_hosting_cfg_v1';
const GEMINI_MODEL = "gemini-3-flash-preview";

// ---------- GEMINI API ----------
function getActiveGeminiKey() {
  try {
    const cfg = JSON.parse(localStorage.getItem(PUB_CFG_KEY) || '{}');
    if (cfg.geminiApiKey && cfg.geminiApiKey.trim()) return cfg.geminiApiKey.trim();
  } catch (e) {}
  return ""; // Injected automatically by Canvas runtime when empty
}

async function callGeminiAPI(payload, retries = 3) {
  const apiKey = getActiveGeminiKey();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  let delay = 1000;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response');
      return text;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
    }
  }
}

// ---------- UTILITIES ----------
function playTimerChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.45);
    });
  } catch (e) {}
}

let toastTimer;
function showToast(msg, icon = '✨') {
  const el = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast-icon').textContent = icon;
  el.classList.remove('opacity-0', '-translate-y-2');
  el.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('opacity-0', '-translate-y-2');
    el.classList.remove('opacity-100', 'translate-y-0');
  }, 2700);
}

function formatRp(num) {
  return 'Rp ' + Math.round(num || 0).toLocaleString('id-ID');
}

function formatShortRp(num) {
  if (num >= 1000) return 'Rp ' + Math.round(num / 1000) + 'rb';
  return formatRp(num);
}

// ---------- DATA ----------
const INITIAL_RECIPES = [
  {
    id: 'r01', emoji: '🍗', title: 'Ayam Goreng Kuning', category: 'Lauk Utama', time: 20,
    appliances: ['Kompor', 'Wajan', 'Teflon', 'Chopper'], batchFriendly: true, isAI: false, favorite: true, fromPlan: true,
    prepNote: 'Haluskan bumbu kuning & ungkep ayam 15 menit; simpan di wadah thinwall kulkas hingga 4 hari.',
    storageTip: 'Simpan ayam ungkep dalam wadah thinwall kedap udara di kulkas (tahan 4 hari) atau freezer (3 minggu). Goreng dadakan 3 menit saat akan makan.',
    steps: [
      { phase: 'Persiapan', title: 'Haluskan Bumbu Kuning', minutes: 4, text: 'Haluskan bawang putih, kunyit, kemiri sangrai, ketumbar, dan garam dengan Chopper atau ulekan.', detail: 'Sangrai kemiri 1 menit di wajan kering agar langu hilang dan bumbu ungkep lebih gurih wangi.' },
      { phase: 'Cara Memasak', title: 'Ungkep Ayam Bumbu Kuning', minutes: 12, text: 'Susun ayam di wajan, balur bumbu kuning, tuang 150 ml air, dan ungkep api kecil tertutup hingga air menyusut.', detail: 'Gunakan api kecil agar kaldu ayam keluar perlahan dan bumbu meresap sampai ke tulang tanpa gosong.' },
      { phase: 'Cara Memasak', title: 'Goreng Keemasan', minutes: 4, text: 'Panaskan minyak secukupnya, goreng ayam ungkep 2 menit tiap sisi hingga kuning keemasan.', detail: 'Karena ayam sudah matang saat diungkep, jangan menggoreng terlalu lama agar daging tetap juicy di dalam.' }
    ],
    ingredients: [
      { name: 'Ayam Fillet / Potong', qty: 250, unit: 'g', category: 'Protein & Lauk', pricePerUnit: 40 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Kemiri', qty: 10, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 60 },
      { name: 'Minyak Goreng', qty: 25, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 18 }
    ]
  },
  {
    id: 'r02', emoji: '🍳', title: 'Nasi Goreng Kampung', category: 'Lauk Utama', time: 12,
    appliances: ['Kompor', 'Wajan', 'Teflon'], batchFriendly: false, isAI: false, favorite: true, fromPlan: true,
    prepNote: 'Gunakan nasi putih dingin semalam agar butiran terpisah pulen.',
    storageTip: 'Sajikan hangat; cocok juga untuk bekal makan siang hari yang sama.',
    steps: [
      { phase: 'Persiapan', title: 'Siapkan Bumbu & Nasi Dingin', minutes: 3, text: 'Cincang bawang merah, bawang putih, dan iris daun bawang. Aduk rata nasi dingin dengan kecap manis.', detail: 'Mencampur kecap manis langsung ke nasi dingin membuat warna nasi goreng merata tanpa menggumpal.' },
      { phase: 'Cara Memasak', title: 'Orak-Arik & Sangrai Nasi', minutes: 9, text: 'Tumis bumbu hingga wangi, buat telur orak-arik di sisi wajan, lalu masukkan nasi dan aduk api besar hingga berasap.', detail: 'Tanda nasi goreng matang sempurna adalah butiran nasi sedikit melompat di wajan dan beraroma smoky.' }
    ],
    ingredients: [
      { name: 'Beras Pandan Wangi', qty: 150, unit: 'g', category: 'Beras & Serealia', pricePerUnit: 17 },
      { name: 'Telur Ayam', qty: 1, unit: 'butir', category: 'Protein & Lauk', pricePerUnit: 2000 },
      { name: 'Bawang Merah', qty: 20, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Daun Bawang', qty: 1, unit: 'batang', category: 'Sayur', pricePerUnit: 500 },
      { name: 'Kecap Manis', qty: 15, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 25 }
    ]
  },
  {
    id: 'r03', emoji: '🥚', title: 'Telur Dadar Daun Bawang', category: 'Lauk Utama', time: 10,
    appliances: ['Kompor', 'Wajan', 'Teflon'], batchFriendly: false, isAI: false, favorite: true, fromPlan: true,
    prepNote: 'Iris daun bawang & bawang merah di wadah kecil siap kocok pagi hari.',
    storageTip: 'Paling nikmat disajikan hangat langsung setelah dimasak.',
    steps: [
      { phase: 'Persiapan', title: 'Iris & Kocok Adonan Telur', minutes: 3, text: 'Iris halus daun bawang dan bawang merah, lalu kocok lepas bersama telur, garam, dan lada.', detail: 'Tambahkan 1 sdm air matang saat mengocok telur agar hasil dadar lebih tebal, lembut, dan tidak kempes.' },
      { phase: 'Cara Memasak', title: 'Dadar di Teflon Panas', minutes: 7, text: 'Tuang adonan ke teflon berminyak panas api sedang. Masak 3 menit hingga bagian bawah kecokelatan lalu balik.', detail: 'Tunggu pinggiran telur mulai mengering dan berpori sebelum dibalik agar dadar tidak hancur.' }
    ],
    ingredients: [
      { name: 'Telur Ayam', qty: 2, unit: 'butir', category: 'Protein & Lauk', pricePerUnit: 2000 },
      { name: 'Daun Bawang', qty: 2, unit: 'batang', category: 'Sayur', pricePerUnit: 500 },
      { name: 'Bawang Merah', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Minyak Goreng', qty: 15, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 18 }
    ]
  },
  {
    id: 'r04', emoji: '🥬', title: 'Tumis Sawi Hijau', category: 'Sayur', time: 8,
    appliances: ['Kompor', 'Wajan', 'Teflon'], batchFriendly: false, isAI: false, favorite: false, fromPlan: true,
    prepNote: 'Cuci & potong sawi hijau pisahkan batang dan daun.',
    storageTip: 'Tahan maksimal 24 jam di kulkas; panaskan cepat 30 detik.',
    steps: [
      { phase: 'Persiapan', title: 'Pisahkan Batang & Daun Sawi', minutes: 3, text: 'Potong sawi hijau 3 cm, pisahkan batang keras dan daunnya, lalu geprek bawang putih.', detail: 'Memisahkan batang dan daun mencegah daun terlalu layu saat menunggu batang empuk.' },
      { phase: 'Cara Memasak', title: 'Tumis Api Besar', minutes: 5, text: 'Tumis bawang putih hingga harum keemasan, masukkan batang sawi 1 menit, lalu daun sawi, garam, dan 2 sdm air.', detail: 'Gunakan api besar selama 2 menit saja agar warna sawi tetap hijau cerah dan renyah.' }
    ],
    ingredients: [
      { name: 'Sawi Hijau', qty: 1, unit: 'ikat', category: 'Sayur', pricePerUnit: 3500 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Minyak Goreng', qty: 10, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 18 }
    ]
  },
  {
    id: 'r05', emoji: '🥣', title: 'Sayur Bening Bayam Jagung', category: 'Sayur', time: 12,
    appliances: ['Kompor', 'Wajan'], batchFriendly: false, isAI: false, favorite: true, fromPlan: true,
    prepNote: 'Petik daun bayam dan potong jagung manis.',
    storageTip: 'Sayur bayam sebaiknya dihabiskan dalam 6 jam setelah matang.',
    steps: [
      { phase: 'Persiapan', title: 'Siapkan Bayam & Jagung', minutes: 4, text: 'Petik daun bayam muda, cuci bersih, iris tipis bawang merah, dan potong jagung manis.', detail: 'Pilih daun bayam yang segar dan tidak berlendir agar kuah bening terasa manis alami.' },
      { phase: 'Cara Memasak', title: 'Rebus Jagung lalu Bayam', minutes: 8, text: 'Didihkan 400 ml air bersama bawang merah dan jagung selama 5 menit. Masukkan bayam, garam, dan sejumput gula 1 menit lalu angkat.', detail: 'Jangan merebus bayam terlalu lama agar vitaminnya terjaga dan warnanya tidak menghitam.' }
    ],
    ingredients: [
      { name: 'Bayam Hijau', qty: 1, unit: 'ikat', category: 'Sayur', pricePerUnit: 3500 },
      { name: 'Jagung Manis', qty: 1, unit: 'buah', category: 'Sayur', pricePerUnit: 3000 },
      { name: 'Bawang Merah', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 }
    ]
  },
  {
    id: 'r06', emoji: '🍲', title: 'Soto Lamongan', category: 'Lauk Utama', time: 28,
    appliances: ['Kompor', 'Wajan'], batchFriendly: true, isAI: false, favorite: true, fromPlan: true,
    prepNote: 'Rebus kuah soto terpisah dari soun agar soun tidak mengembang saat disimpan.',
    storageTip: 'Simpan kuah kaldu soto & ayam suwir di thinwall kulkas (awet 3 hari). Seduh soun saat akan makan.',
    steps: [
      { phase: 'Persiapan', title: 'Siapkan Bumbu Kuning & Soun', minutes: 6, text: 'Haluskan bawang putih, bawang merah, kunyit, dan kemiri. Rendam soun dalam air suhu ruang.', detail: 'Gunakan air suhu ruang untuk merendam soun agar teksturnya kenyal dan tidak mudah putus.' },
      { phase: 'Cara Memasak', title: 'Rebus Kaldu Ayam & Suwir', minutes: 22, text: 'Tumis bumbu halus hingga matang, masukkan ke panci berisi 500 ml air dan ayam. Rebus 18 menit lalu suwir ayamnya.', detail: 'Sajikan kuah kuning panas bersama suwiran ayam, telur rebus, soun, dan taburan daun bawang.' }
    ],
    ingredients: [
      { name: 'Ayam Fillet / Potong', qty: 200, unit: 'g', category: 'Protein & Lauk', pricePerUnit: 40 },
      { name: 'Soun', qty: 1, unit: 'pack', category: 'Beras & Serealia', pricePerUnit: 3000 },
      { name: 'Telur Ayam', qty: 1, unit: 'butir', category: 'Protein & Lauk', pricePerUnit: 2000 },
      { name: 'Daun Bawang', qty: 1, unit: 'batang', category: 'Sayur', pricePerUnit: 500 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 }
    ]
  },
  {
    id: 'r07', emoji: '🥔', title: 'Semur Tahu Kentang', category: 'Lauk Utama', time: 20,
    appliances: ['Kompor', 'Wajan', 'Teflon'], batchFriendly: true, isAI: false, favorite: true, fromPlan: false,
    prepNote: 'Potong dadu tahu putih & kentang, goreng berkulit agar tidak hancur saat disimpan.',
    storageTip: 'Tahan 4 hari di kulkas! Bumbu kecapnya makin meresap di hari ke-2 dan ke-3.',
    steps: [
      { phase: 'Persiapan', title: 'Goreng Berkulit Tahu & Kentang', minutes: 7, text: 'Potong dadu tahu putih dan kentang, goreng sebentar hingga permukaan berkulit.', detail: 'Lapisan kulit luar membuat tahu dan kentang kokoh saat dihangatkan berulang untuk meal prep.' },
      { phase: 'Cara Memasak', title: 'Masak Kuah Semur Kecap', minutes: 13, text: 'Tumis bawang merah & bawang putih halus hingga harum, tuang 200 ml air, kecap manis, lada, lalu masukkan tahu & kentang.', detail: 'Masak api kecil hingga kuah menyusut setengah dan mengental cokelat mengilap.' }
    ],
    ingredients: [
      { name: 'Tahu Putih', qty: 3, unit: 'potong', category: 'Protein & Lauk', pricePerUnit: 1000 },
      { name: 'Kentang', qty: 1, unit: 'buah', category: 'Sayur', pricePerUnit: 2500 },
      { name: 'Kecap Manis', qty: 20, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 25 },
      { name: 'Bawang Merah', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 }
    ]
  },
  {
    id: 'r08', emoji: '🥦', title: 'Capcay Sayur', category: 'Sayur', time: 12,
    appliances: ['Kompor', 'Wajan', 'Teflon'], batchFriendly: true, isAI: false, favorite: true, fromPlan: false,
    prepNote: 'Iris serong wortel, potong sawi hijau, dan belah tomat.',
    storageTip: 'Tahan 2 hari di kulkas dalam wadah tertutup.',
    steps: [
      { phase: 'Persiapan', title: 'Potong Seragam Sayuran', minutes: 4, text: 'Iris serong wortel tipis agar cepat empuk, potong sawi hijau, dan cincang bawang putih.', detail: 'Ketebalan irisan wortel ±3 mm memastikan wortel matang bersamaan dengan sayuran hijau.' },
      { phase: 'Cara Memasak', title: 'Tumis & Kentalkan Kuah', minutes: 8, text: 'Tumis bawang putih harum, masukkan wortel dan 100 ml air selama 3 menit. Tambahkan sawi, tomat, garam, dan lada.', detail: 'Tuang larutan 1 sdt maizena saat kuah mendidih agar saus mengilap lembut menyelimuti sayur.' }
    ],
    ingredients: [
      { name: 'Wortel', qty: 1, unit: 'buah', category: 'Sayur', pricePerUnit: 1500 },
      { name: 'Sawi Hijau', qty: 1, unit: 'ikat', category: 'Sayur', pricePerUnit: 3500 },
      { name: 'Tomat', qty: 1, unit: 'buah', category: 'Sayur', pricePerUnit: 1500 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 }
    ]
  },
  {
    id: 'r09', emoji: '🍣', title: 'Chicken Egg Roll Kukus', category: 'Lauk Utama', time: 25,
    appliances: ['Kompor', 'Wajan', 'Teflon', 'Kukusan', 'Chopper'], batchFriendly: true, isAI: false, favorite: true, fromPlan: false,
    prepNote: 'Giling ayam & wortel dengan Chopper, gulung dalam kulit dadar telur lalu kukus.',
    storageTip: 'Juara meal prep! Simpan roll kukus di freezer hingga 3 minggu; potong serong & goreng 2 menit saat makan.',
    steps: [
      { phase: 'Persiapan', title: 'Giling Adonan Ayam & Buat Kulit Dadar', minutes: 10, text: 'Haluskan ayam fillet, bawang putih parut, dan wortel cincang di Chopper. Dadar tipis telur di teflon sebagai kulit.', detail: 'Jangan terlalu halus menggiling ayam agar tekstur chicken roll tetap padat dan juicy saat digigit.' },
      { phase: 'Cara Memasak', title: 'Gulung & Kukus 15 Menit', minutes: 15, text: 'Ratakan adonan ayam di atas kulit telur, gulung padat, lalu kukus selama 15 menit hingga matang.', detail: 'Biarkan dingin suhu ruang sebelum dipotong serong agar gulungan tidak terbuka.' }
    ],
    ingredients: [
      { name: 'Ayam Fillet / Potong', qty: 250, unit: 'g', category: 'Protein & Lauk', pricePerUnit: 40 },
      { name: 'Telur Ayam', qty: 2, unit: 'butir', category: 'Protein & Lauk', pricePerUnit: 2000 },
      { name: 'Wortel', qty: 1, unit: 'buah', category: 'Sayur', pricePerUnit: 1500 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 }
    ]
  },
  {
    id: 'r10', emoji: '🥬', title: 'Tumis Pakcoy Bawang Putih', category: 'Pelengkap', time: 8,
    appliances: ['Kompor', 'Wajan', 'Teflon'], batchFriendly: false, isAI: false, favorite: false, fromPlan: false,
    prepNote: 'Belah dua pakcoy memanjang & cuci sela pangkal batangnya.',
    storageTip: 'Paling renyah dinikmati segar hari itu.',
    steps: [
      { phase: 'Persiapan', title: 'Belah Pakcoy & Cincang Bawang', minutes: 3, text: 'Belah pakcoy memanjang jadi 2 bagian, cincang halus bawang putih.', detail: 'Rendam pakcoy sebentar di air garam 2 menit untuk membersihkan sela pangkal daun.' },
      { phase: 'Cara Memasak', title: 'Tumis Cepat Saus Gurih', minutes: 5, text: 'Tumis bawang putih hingga kuning wangi, masukkan pakcoy, sedikit kecap manis, garam, dan 3 sdm air selama 2 menit.', detail: 'Angkat saat batang pakcoy berubah hijau mengilap agar teksturnya tetap renyah berair.' }
    ],
    ingredients: [
      { name: 'Pakcoy', qty: 2, unit: 'ikat', category: 'Sayur', pricePerUnit: 2500 },
      { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
      { name: 'Kecap Manis', qty: 10, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 25 }
    ]
  }
];

const DAYS_TEMPLATE = [
  { day: 'Jumat', dateNum: '4' },
  { day: 'Sabtu', dateNum: '5' },
  { day: 'Minggu', dateNum: '6' },
  { day: 'Senin', dateNum: '7' },
  { day: 'Selasa', dateNum: '8' },
  { day: 'Rabu', dateNum: '9' },
  { day: 'Kamis', dateNum: '10' }
];

const DEFAULT_STATE = {
  activeTab: 'rencana',
  autoStrategy: 'ai_balanced',
  stokLocFilter: 'Semua',
  shopFilter: 'all',
  recipeFilter: 'Semua',
  modalPortionMult: 1,
  settings: {
    portionCount: 1,
    weeklyBudget: 200000,
    planDays: 5,
    menuPackage: 'lauk_sayur',
    dietType: 'Tanpa diet khusus',
    cookingStyle: 'Cepat & mudah',
    appliances: [
      { name: 'Kompor', active: true },
      { name: 'Wajan', active: true },
      { name: 'Penanak nasi', active: true },
      { name: 'Kukusan', active: true },
      { name: 'Teflon', active: true },
      { name: 'Chopper', active: true }
    ],
    avoided: ['cabai', 'tauge']
  },
  stok: [
    { id: 'st1', emoji: '🥬', name: 'Bayam Hijau', location: 'Kulkas', category: 'Sayur', qty: 1, unit: 'ikat', status: 'Pakai Dulu', note: 'Rak sayur bawah, segar 2 hari lagi' },
    { id: 'st2', emoji: '🌱', name: 'Daun Bawang', location: 'Kulkas', category: 'Sayur', qty: 4, unit: 'batang', status: 'Pakai Dulu', note: 'Sudah dicuci di kotak thinwall' },
    { id: 'st3', emoji: '🧈', name: 'Tahu Putih', location: 'Kulkas', category: 'Protein & Lauk', qty: 4, unit: 'potong', status: 'Pakai Dulu', note: 'Rendam air matang di kulkas' },
    { id: 'st4', emoji: '🥚', name: 'Telur Ayam', location: 'Kulkas', category: 'Protein & Lauk', qty: 8, unit: 'butir', status: 'Tersedia', note: 'Rak pintu kulkas' },
    { id: 'st5', emoji: '🥕', name: 'Wortel', location: 'Kulkas', category: 'Sayur', qty: 3, unit: 'buah', status: 'Tersedia', note: 'Laci sayur bawah' },
    { id: 'st6', emoji: '🥬', name: 'Sawi Hijau', location: 'Kulkas', category: 'Sayur', qty: 0, unit: 'ikat', status: 'Habis', note: 'Habis dipakai tumis kemarin' },

    { id: 'st7', emoji: '🍗', name: 'Ayam Fillet / Potong', location: 'Freezer', category: 'Protein & Lauk', qty: 400, unit: 'g', status: 'Tersedia', note: 'Sudah dibagi 2 pack meal prep' },
    { id: 'st8', emoji: '🌽', name: 'Jagung Manis', location: 'Freezer', category: 'Sayur', qty: 1, unit: 'buah', status: 'Tersedia', note: 'Kontainer freezer atas' },

    { id: 'st9', emoji: '🍚', name: 'Beras Pandan Wangi', location: 'Lemari Dapur', category: 'Beras & Serealia', qty: 1500, unit: 'g', status: 'Tersedia', note: 'Toples beras utama' },
    { id: 'st10', emoji: '🧄', name: 'Bawang Putih', location: 'Lemari Dapur', category: 'Bumbu Dapur', qty: 80, unit: 'g', status: 'Tersedia', note: 'Keranjang bumbu terbuka' },
    { id: 'st11', emoji: '🧅', name: 'Bawang Merah', location: 'Lemari Dapur', category: 'Bumbu Dapur', qty: 75, unit: 'g', status: 'Tersedia', note: 'Keranjang bumbu terbuka' },
    { id: 'st12', emoji: '🍾', name: 'Kecap Manis', location: 'Lemari Dapur', category: 'Bumbu Dapur', qty: 100, unit: 'ml', status: 'Tersedia', note: 'Botol rak bumbu' },
    { id: 'st13', emoji: '🫒', name: 'Minyak Goreng', location: 'Lemari Dapur', category: 'Bumbu Dapur', qty: 0, unit: 'ml', status: 'Habis', note: 'Habis, perlu beli pouch 1L' }
  ],
  recipes: INITIAL_RECIPES,
  mealPlan: [],
  boughtMap: {},
  manualShopping: [],
  checkedStepsMap: {},
  aiStepNotesMap: {},
  aiChatHistoryMap: {}
};

// ---------- STATE MANAGEMENT ----------
let state = loadState();
let activeTimers = {};

function getState() {
  return state;
}

function setState(newState) {
  state = newState;
  window.state = newState;
  saveState();
}

window.state = state;
window.getState = getState;
window.setState = setState;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.recipes) && Array.isArray(parsed.stok)) {
        return { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...parsed };
      }
    }
  } catch (e) { console.error(e); }
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveState() {
  window.state = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (typeof window.pushStateToCloud === 'function') {
      window.pushStateToCloud(window.getCleanStateForCloud());
    }
  } catch (e) { console.error(e); }
}

// ---------- AUTH UI BRIDGES (DIPANGGIL DARI firebase.js) ----------
function getCleanStateForCloud() {
  return JSON.parse(JSON.stringify(state));
}

function getLocalGuestSnapshot() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function applyCloudStateToApp(remoteData) {
  state = { ...JSON.parse(JSON.stringify(DEFAULT_STATE)), ...remoteData };
  window.state = state;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  renderAll();
}

window._authFormMode = 'login';
function setAuthFormMode(mode) {
  window._authFormMode = mode;
  const loginTab = document.getElementById('tab-auth-login');
  const regTab = document.getElementById('tab-auth-register');
  const nameField = document.getElementById('auth-name-field');
  const submitBtn = document.getElementById('auth-submit-btn');
  const errBox = document.getElementById('auth-error-msg');
  errBox.classList.add('hidden');

  if (mode === 'register') {
    regTab.classList.add('bg-white', 'text-ink-900', 'shadow-2xs');
    regTab.classList.remove('text-ink-500');
    loginTab.classList.remove('bg-white', 'text-ink-900', 'shadow-2xs');
    loginTab.classList.add('text-ink-500');
    nameField.classList.remove('hidden');
    submitBtn.textContent = 'Daftar & Simpan ke Cloud';
  } else {
    loginTab.classList.add('bg-white', 'text-ink-900', 'shadow-2xs');
    loginTab.classList.remove('text-ink-500');
    regTab.classList.remove('bg-white', 'text-ink-900', 'shadow-2xs');
    regTab.classList.add('text-ink-500');
    nameField.classList.add('hidden');
    submitBtn.textContent = 'Masuk ke Akun';
  }
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error-msg');
  if (el) {
    el.textContent = msg;
    el.classList.remove('hidden');
  }
}

function openAuthModal() {
  const m = document.getElementById('modal-auth');
  const errBox = document.getElementById('auth-error-msg');
  if (errBox) errBox.classList.add('hidden');
  updateAccountUI();
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function continueAsGuest() {
  closeModal('modal-auth');
  showToast('Melanjutkan sebagai Tamu — semua data tersimpan otomatis di perangkat ini!', '💾');
}

function updateAccountUI() {
  const session = window.cloudSession || { user: null, isAnonymous: true, synced: false };
  const isSignedIn = Boolean(session.user && !session.isAnonymous);
  const user = session.user;

  const displayName = isSignedIn
    ? (user.displayName || (user.email ? user.email.split('@')[0] : 'Aliza'))
    : 'Tamu DapurAliza';
  const emailStr = isSignedIn
    ? (user.email || 'Akun Cloud Aktif')
    : 'Masuk untuk sinkronisasi otomatis antar HP & Laptop';
  const photoUrl = isSignedIn ? user.photoURL : null;
  const initial = displayName.charAt(0).toUpperCase();

  const hr = new Date().getHours();
  let greet = 'Selamat pagi';
  if (hr >= 11 && hr < 15) greet = 'Selamat siang';
  else if (hr >= 15 && hr < 18) greet = 'Selamat sore';
  else if (hr >= 18 || hr < 4) greet = 'Selamat malam';
  document.getElementById('header-greeting').textContent = isSignedIn ? `${greet}, ${displayName.split(' ')[0]}!` : `${greet}!`;

  const syncPill = document.getElementById('cloud-sync-pill');
  if (syncPill) {
    if (isSignedIn) {
      syncPill.textContent = '☁️ Tersinkronisasi';
      syncPill.className = 'inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-sage-100 border border-sage-300 text-sage-700 shadow-2xs transition';
    } else {
      syncPill.textContent = '💾 Mode Lokal';
      syncPill.className = 'inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white border border-[#EDE8E0] text-ink-700 shadow-2xs transition';
    }
  }

  const headerAvatarBox = document.getElementById('header-avatar-box');
  const headerAccLabel = document.getElementById('header-account-label');
  if (headerAvatarBox && headerAccLabel) {
    if (photoUrl) {
      headerAvatarBox.innerHTML = `<img src="${photoUrl}" alt="Avatar" class="w-full h-full object-cover" onerror="this.parentElement.textContent='${initial}'" />`;
    } else {
      headerAvatarBox.textContent = isSignedIn ? initial : 'A';
    }
    headerAccLabel.textContent = isSignedIn ? displayName.split(' ')[0] : 'Masuk';
  }

  const profAvatarLg = document.getElementById('profile-avatar-lg');
  const profName = document.getElementById('profile-display-name');
  const profEmail = document.getElementById('profile-email-text');
  const profBadge = document.getElementById('profile-sync-badge');
  const profBtn = document.getElementById('profile-auth-action-btn');
  const mergeBanner = document.getElementById('guest-merge-banner');

  if (profAvatarLg) {
    if (photoUrl) {
      profAvatarLg.innerHTML = `<img src="${photoUrl}" alt="Avatar" class="w-full h-full object-cover" onerror="this.parentElement.textContent='${initial}'" />`;
    } else {
      profAvatarLg.textContent = initial;
    }
  }
  if (profName) profName.textContent = displayName;
  if (profEmail) profEmail.textContent = emailStr;
  if (profBadge) {
    if (isSignedIn) {
      profBadge.textContent = '☁️ Tersinkronisasi';
      profBadge.className = 'inline-block bg-sage-100 text-sage-700 border border-sage-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full';
    } else {
      profBadge.textContent = '💾 Mode Lokal';
      profBadge.className = 'inline-block bg-cream text-ink-700 border border-[#EDE8E0] text-[10px] font-extrabold px-2 py-0.5 rounded-full';
    }
  }
  if (profBtn) profBtn.textContent = isSignedIn ? 'Kelola / Keluar' : 'Masuk / Daftar';
  if (mergeBanner) {
    if (isSignedIn && getLocalGuestSnapshot()) mergeBanner.classList.remove('hidden');
    else mergeBanner.classList.add('hidden');
  }

  const signedInView = document.getElementById('auth-signed-in-view');
  const guestView = document.getElementById('auth-guest-view');
  const modalTitle = document.getElementById('auth-modal-title');
  if (signedInView && guestView) {
    if (isSignedIn) {
      signedInView.classList.remove('hidden');
      guestView.classList.add('hidden');
      if (modalTitle) modalTitle.textContent = 'Akun DapurAliza';
      const mAvatar = document.getElementById('modal-user-avatar');
      if (mAvatar) {
        mAvatar.innerHTML = photoUrl
          ? `<img src="${photoUrl}" alt="Avatar" class="w-full h-full object-cover" onerror="this.parentElement.textContent='${initial}'" />`
          : initial;
      }
      document.getElementById('modal-user-name').textContent = displayName;
      document.getElementById('modal-user-email').textContent = emailStr;
    } else {
      signedInView.classList.add('hidden');
      guestView.classList.remove('hidden');
      if (modalTitle) modalTitle.textContent = 'Masuk ke DapurAliza';
    }
  }
}

// Expose required cross-file functions to window
window.getCleanStateForCloud = getCleanStateForCloud;
window.applyCloudStateToApp = applyCloudStateToApp;
window.getLocalGuestSnapshot = getLocalGuestSnapshot;
window.updateAccountUI = updateAccountUI;
window.showToast = showToast;
window.showAuthError = showAuthError;
window.closeModal = closeModal;
window.setAuthFormMode = setAuthFormMode;
window.openAuthModal = openAuthModal;
window.continueAsGuest = continueAsGuest;

// ---------- HOSTING CONFIG ----------
function toggleHostingAccordion() {
  const body = document.getElementById('hosting-acc-body');
  const chev = document.getElementById('hosting-acc-chevron');
  const hidden = body.classList.toggle('hidden');
  chev.textContent = hidden ? 'Buka ▾' : 'Tutup ▴';
  if (!hidden) {
    try {
      const cfg = JSON.parse(localStorage.getItem(PUB_CFG_KEY) || '{}');
      document.getElementById('pub-gemini-key').value = cfg.geminiApiKey || '';
      document.getElementById('pub-firebase-json').value = cfg.firebaseConfig ? JSON.stringify(cfg.firebaseConfig, null, 2) : '';
    } catch (e) {}
  }
}

function savePublicHostingConfig(e) {
  e.preventDefault();
  const geminiApiKey = document.getElementById('pub-gemini-key').value.trim();
  const rawFb = document.getElementById('pub-firebase-json').value.trim();
  let firebaseConfig = null;
  if (rawFb) {
    try {
      firebaseConfig = JSON.parse(rawFb);
    } catch (err) {
      showToast('Format JSON Firebase tidak valid!', '⚠️');
      return;
    }
  }
  localStorage.setItem(PUB_CFG_KEY, JSON.stringify({ geminiApiKey, firebaseConfig }));
  showToast('Konfigurasi DapurAliza disimpan! Memuat ulang...', '🌐');
  setTimeout(() => location.reload(), 900);
}

function clearPublicHostingConfig() {
  localStorage.removeItem(PUB_CFG_KEY);
  showToast('Konfigurasi dihapus — kembali ke pengaturan default');
  setTimeout(() => location.reload(), 800);
}

function openInstallPwaModal() {
  const m = document.getElementById('modal-install-pwa');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

// ---------- MEAL PLANNER ----------
function getEligibleRecipes() {
  const avoidedLower = state.settings.avoided.map(a => a.toLowerCase().trim());
  const activeTools = state.settings.appliances.filter(a => a.active).map(a => a.name.toLowerCase());

  return state.recipes.filter(r => {
    const hasAvoided = r.ingredients.some(ing =>
      avoidedLower.some(av => {
        if (!av) return false;
        if (av.includes('cabai') || av.includes('pedas')) {
          return ing.name.toLowerCase().includes('cabai') || r.title.toLowerCase().includes('pedas') || r.title.toLowerCase().includes('balado');
        }
        return ing.name.toLowerCase().includes(av) || r.title.toLowerCase().includes(av);
      })
    );
    if (hasAvoided) return false;
    return r.appliances.some(tool => activeTools.includes(tool.toLowerCase()));
  });
}

function findMatchingStok(ingName) {
  const needle = ingName.toLowerCase().trim();
  return state.stok.find(s => {
    const hay = s.name.toLowerCase().trim();
    return hay === needle || hay.includes(needle) || needle.includes(hay);
  });
}

function scoreRecipeByStok(recipe) {
  let score = 0;
  recipe.ingredients.forEach(ing => {
    const st = findMatchingStok(ing.name);
    if (st && st.qty > 0 && st.status !== 'Habis') {
      score += st.status === 'Pakai Dulu' ? 40 : 18;
    }
  });
  if (recipe.favorite) score += 6;
  if (recipe.isAI) score += 8;
  return score;
}

function getRecipeEstCost(recipe, portionMult = null) {
  const mult = portionMult !== null ? portionMult : Number(state.settings.portionCount || 1);
  return recipe.ingredients.reduce((sum, ing) => sum + (ing.qty * mult * ing.pricePerUnit), 0);
}

async function runSmartMealPlanner(strategy = 'ai_balanced', silent = false) {
  state.autoStrategy = strategy;
  const iconEl = document.getElementById('sparkle-icon');
  const btnLabel = document.getElementById('btn-auto-plan-label');
  if (iconEl) {
    iconEl.classList.remove('spin-sparkle');
    void iconEl.offsetWidth;
    iconEl.classList.add('spin-sparkle');
  }

  if (strategy === 'ai_balanced' && !silent) {
    if (btnLabel) btnLabel.textContent = 'AI Menyusun Jadwal...';
    try {
      const aiSuccess = await tryGeminiSchedulePlanner();
      if (btnLabel) btnLabel.textContent = 'Susun Meal Prep Otomatis';
      if (aiSuccess) return;
    } catch (e) {
      if (btnLabel) btnLabel.textContent = 'Susun Meal Prep Otomatis';
    }
  }

  let pool = getEligibleRecipes();
  if (pool.length < 3) pool = [...state.recipes];

  if (strategy === 'use_stock' || strategy === 'ai_balanced') {
    pool = [...pool].sort((a, b) => (scoreRecipeByStok(b) + Math.random() * 14) - (scoreRecipeByStok(a) + Math.random() * 14));
  } else if (strategy === 'batch') {
    pool = [...pool].sort((a, b) => ((b.batchFriendly ? 35 : 0) + scoreRecipeByStok(b) * 0.4 + Math.random() * 12) - ((a.batchFriendly ? 35 : 0) + scoreRecipeByStok(a) * 0.4 + Math.random() * 12));
  } else if (strategy === 'frugal') {
    pool = [...pool].sort((a, b) => (getRecipeEstCost(a) + Math.random() * 2500) - (getRecipeEstCost(b) + Math.random() * 2500));
  } else if (strategy === 'fast15') {
    const fastPool = pool.filter(r => r.time <= 15);
    pool = (fastPool.length >= 4 ? fastPool : pool).sort(() => Math.random() - 0.5);
  }

  const mains = pool.filter(r => r.category === 'Lauk Utama');
  const veggies = pool.filter(r => r.category === 'Sayur' || r.category === 'Pelengkap');
  const numDays = Number(state.settings.planDays || 5);
  const includeVeg = state.settings.menuPackage === 'lauk_sayur';

  const newPlan = [];
  let prevMainId = null;
  let prevVegId = null;

  for (let i = 0; i < numDays; i++) {
    const dayMeta = DAYS_TEMPLATE[i % DAYS_TEMPLATE.length];

    if (strategy === 'batch' && i % 2 === 1 && newPlan[i - 1]) {
      newPlan.push({
        day: dayMeta.day,
        dateNum: dayMeta.dateNum,
        isBatchLeftover: true,
        recipeIds: [...newPlan[i - 1].recipeIds]
      });
      continue;
    }

    const dayRecipes = [];
    const mainCands = mains.filter(m => m.id !== prevMainId);
    const chosenMain = (mainCands.length ? mainCands : mains)[i % (mainCands.length || mains.length)];
    if (chosenMain) {
      dayRecipes.push(chosenMain.id);
      prevMainId = chosenMain.id;
    }

    if (includeVeg && veggies.length > 0) {
      const vegCands = veggies.filter(v => v.id !== prevVegId);
      const chosenVeg = (vegCands.length ? vegCands : veggies)[i % (vegCands.length || veggies.length)];
      if (chosenVeg) {
        dayRecipes.push(chosenVeg.id);
        prevVegId = chosenVeg.id;
      }
    }

    newPlan.push({
      day: dayMeta.day,
      dateNum: dayMeta.dateNum,
      isBatchLeftover: false,
      recipeIds: dayRecipes
    });
  }

  state.mealPlan = newPlan;
  state.boughtMap = {};
  saveState();
  renderAll();

  if (!silent) {
    const labels = {
      ai_balanced: 'Rekomendasi AI berbasis stok & budget',
      use_stock: 'Habiskan Stok Dulu',
      batch: 'Batch 2-3 Hari',
      frugal: 'Hemat Anak Kos',
      fast15: 'Serba 15 Menit'
    };
    showToast(`Jadwal "${labels[strategy]}" & daftar belanja otomatis disusun!`);
  }
}

async function tryGeminiSchedulePlanner() {
  const eligible = getEligibleRecipes();
  const numDays = Number(state.settings.planDays || 5);
  const stokSummary = state.stok.filter(s => s.qty > 0 && s.status !== 'Habis')
    .map(s => `${s.name} (${s.qty} ${s.unit}, status: ${s.status})`).join(', ');
  const catalog = eligible.map(r => `${r.id}: ${r.title} [${r.category}, ${r.time}mnt, batch:${r.batchFriendly}]`).join('\n');

  const prompt = `Kamu adalah perencana meal prep DapurAliza. Susun jadwal makan ${numDays} hari dari katalog resep berikut.
Stok dapur tersedia saat ini: ${stokSummary}.
Budget mingguan maksimal: Rp ${state.settings.weeklyBudget}. Porsi: ${state.settings.portionCount} dewasa.
Aturan: Prioritaskan bahan berstatus "Pakai Dulu", tiap hari pilih 1 Lauk Utama${state.settings.menuPackage === 'lauk_sayur' ? ' dan 1 Sayur/Pelengkap' : ''}, hindari menu sama berturut-turut kecuali batch meal prep.
Katalog resep valid:
${catalog}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            recipeIds: { type: "ARRAY", items: { type: "STRING" } },
            isBatchLeftover: { type: "BOOLEAN" }
          },
          required: ["recipeIds", "isBatchLeftover"]
        }
      }
    }
  };

  const rawJson = await callGeminiAPI(payload, 1);
  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed) || parsed.length === 0) return false;

  const validIds = new Set(eligible.map(r => r.id));
  const builtPlan = parsed.slice(0, numDays).map((item, idx) => {
    const dayMeta = DAYS_TEMPLATE[idx % DAYS_TEMPLATE.length];
    const cleanIds = (item.recipeIds || []).filter(id => validIds.has(id));
    return {
      day: dayMeta.day,
      dateNum: dayMeta.dateNum,
      isBatchLeftover: Boolean(item.isBatchLeftover),
      recipeIds: cleanIds.length > 0 ? cleanIds : [eligible[idx % eligible.length].id]
    };
  });

  state.mealPlan = builtPlan;
  state.boughtMap = {};
  saveState();
  renderAll();
  showToast('✨ DapurAliza AI selesai menyusun rencana meal prep mingguanmu!');
  return true;
}

function swapSingleDish(dayIdx, dishPos) {
  const dayObj = state.mealPlan[dayIdx];
  if (!dayObj) return;
  const oldId = dayObj.recipeIds[dishPos];
  const oldRec = state.recipes.find(r => r.id === oldId);
  const targetCat = oldRec ? oldRec.category : 'Lauk Utama';

  const pool = getEligibleRecipes().filter(r => r.category === targetCat && !dayObj.recipeIds.includes(r.id));
  const fallbackPool = getEligibleRecipes().filter(r => !dayObj.recipeIds.includes(r.id));
  const candidates = pool.length > 0 ? pool : fallbackPool;

  if (candidates.length > 0) {
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    dayObj.recipeIds[dishPos] = chosen.id;
    dayObj.isBatchLeftover = false;
    saveState();
    renderAll();
    showToast(`Diganti ke "${chosen.title}"`, '🔄');
  }
}

function toggleBatchPrepGuide() {
  const body = document.getElementById('batch-prep-body');
  const chev = document.getElementById('batch-prep-chevron');
  const hidden = body.classList.toggle('hidden');
  chev.textContent = hidden ? 'Lihat ▾' : 'Tutup ▴';
}

function renderBatchPrepGuide() {
  const uniqueIds = [...new Set(state.mealPlan.flatMap(d => d.recipeIds))];
  const dishes = uniqueIds.map(id => state.recipes.find(r => r.id === id)).filter(Boolean);
  const container = document.getElementById('batch-prep-content');

  if (dishes.length === 0) {
    container.innerHTML = `<p class="text-ink-500">Belum ada rencana harian aktif.</p>`;
    return;
  }

  container.innerHTML = dishes.map(d => `
    <div class="bg-white rounded-xl p-2.5 border border-sage-200 flex items-start gap-2.5">
      <span class="text-lg shrink-0">${d.emoji}</span>
      <div>
        <p class="font-extrabold text-ink-900">${d.title}</p>
        <p class="text-[11px] text-ink-700 mt-0.5">${d.prepNote || d.storageTip}</p>
      </div>
    </div>
  `).join('');
}

// ---------- SHOPPING ----------
function computeAutoShoppingData() {
  const mult = Number(state.settings.portionCount || 1);
  const aggregated = {};

  state.mealPlan.forEach(dayObj => {
    if (dayObj.isBatchLeftover) return;
    dayObj.recipeIds.forEach(rid => {
      const rec = state.recipes.find(r => r.id === rid);
      if (!rec) return;
      rec.ingredients.forEach(ing => {
        const key = ing.name.toLowerCase().trim();
        if (!aggregated[key]) {
          aggregated[key] = {
            key,
            name: ing.name,
            totalNeeded: 0,
            unit: ing.unit,
            category: ing.category || 'Lainnya',
            pricePerUnit: ing.pricePerUnit || 3000
          };
        }
        aggregated[key].totalNeeded += ing.qty * mult;
      });
    });
  });

  const items = [];
  let totalSavedFromStok = 0;

  Object.values(aggregated).forEach(entry => {
    const totalRounded = Math.ceil(entry.totalNeeded * 10) / 10;
    const stokMatch = findMatchingStok(entry.name);
    const availableQty = (stokMatch && stokMatch.status !== 'Habis' && stokMatch.qty > 0) ? stokMatch.qty : 0;

    const coveredQty = Math.min(totalRounded, availableQty);
    const netToBuyQty = Math.max(0, Math.ceil((totalRounded - availableQty) * 10) / 10);

    const estPrice = Math.round((netToBuyQty * entry.pricePerUnit) / 100) * 100;
    const savedRp = Math.round((coveredQty * entry.pricePerUnit) / 100) * 100;
    totalSavedFromStok += savedRp;

    items.push({
      id: 'auto_' + entry.key,
      emoji: getIngredientEmoji(entry.name, entry.category),
      name: entry.name,
      category: entry.category,
      totalNeeded: totalRounded,
      availableQty,
      stokLocation: stokMatch ? stokMatch.location : null,
      netToBuyQty,
      unit: entry.unit,
      estPrice: netToBuyQty > 0 ? Math.max(500, estPrice) : 0,
      fullyCovered: netToBuyQty === 0,
      bought: Boolean(state.boughtMap['auto_' + entry.key]),
      isManual: false
    });
  });

  state.manualShopping.forEach(m => {
    items.push({
      id: m.id,
      emoji: '🛒',
      name: m.name,
      category: m.category || 'Lainnya',
      totalNeeded: 1,
      availableQty: 0,
      stokLocation: null,
      netToBuyQty: 1,
      unit: m.amount,
      estPrice: Number(m.price || 0),
      fullyCovered: false,
      bought: Boolean(state.boughtMap[m.id]),
      isManual: true
    });
  });

  const toBuyItems = items.filter(i => !i.fullyCovered);
  const unboughtItems = toBuyItems.filter(i => !i.bought);
  const totalEstimatedCost = unboughtItems.reduce((sum, i) => sum + i.estPrice, 0);

  return { items, toBuyItems, unboughtItems, totalEstimatedCost, totalSavedFromStok };
}

function shareShoppingListWhatsApp() {
  const shopData = computeAutoShoppingData();
  if (shopData.unboughtItems.length === 0) {
    showToast('Semua item belanja sudah dibeli atau sudah ada di stok!', '🎉');
    return;
  }
  const lines = [
    `🛒 *Daftar Belanja — DapurAliza*`,
    `Estimasi Total: ${formatRp(shopData.totalEstimatedCost)}`,
    ``,
    ...shopData.unboughtItems.map(i => `☐ ${i.name} — ${i.isManual ? i.unit : `${i.netToBuyQty} ${i.unit}`} (~${formatRp(i.estPrice)})`),
    ``,
    `_Disusun otomatis oleh DapurAliza_`
  ];
  const text = lines.join('\n');

  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  ta.remove();

  showToast('Daftar belanja disalin & membuka WhatsApp!', '📲');
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

function getIngredientEmoji(name, category) {
  const n = name.toLowerCase();
  if (n.includes('ayam')) return '🍗';
  if (n.includes('telur')) return '🥚';
  if (n.includes('ikan')) return '🐟';
  if (n.includes('tempe')) return '🧱';
  if (n.includes('tahu')) return '🧈';
  if (n.includes('bayam') || n.includes('sawi') || n.includes('pakcoy') || n.includes('kangkung')) return '🥬';
  if (n.includes('wortel')) return '🥕';
  if (n.includes('kentang')) return '🥔';
  if (n.includes('tomat')) return '🍅';
  if (n.includes('jagung')) return '🌽';
  if (n.includes('daun bawang')) return '🌱';
  if (n.includes('bawang putih')) return '🧄';
  if (n.includes('bawang merah')) return '🧅';
  if (n.includes('beras') || n.includes('soun')) return '🍚';
  if (n.includes('kecap')) return '🍾';
  if (n.includes('minyak')) return '🫒';
  if (category === 'Protein & Lauk') return '🍖';
  if (category === 'Sayur') return '🥗';
  return '🧂';
}

function renderRencana() {
  updateAccountUI();
  const shopData = computeAutoShoppingData();
  const budgetCap = Number(state.settings.weeklyBudget || 200000);
  const remaining = Math.max(0, budgetCap - shopData.totalEstimatedCost);
  const pct = Math.min(100, Math.round((shopData.totalEstimatedCost / budgetCap) * 100));

  document.getElementById('hero-est-spend').textContent = formatShortRp(shopData.totalEstimatedCost);
  document.getElementById('hero-budget-cap').textContent = `/ ${Math.round(budgetCap / 1000)}rb`;
  document.getElementById('hero-budget-bar').style.width = `${pct}%`;
  document.getElementById('hero-remaining-budget').textContent = `Sisa Budget: ${formatShortRp(remaining)}`;

  const savedBadge = document.getElementById('hero-saved-badge');
  if (shopData.totalSavedFromStok > 0) {
    savedBadge.classList.remove('hidden');
    document.getElementById('hero-saved-text').textContent = `Hemat ${formatShortRp(shopData.totalSavedFromStok)} dari stok`;
  } else {
    savedBadge.classList.add('hidden');
  }

  document.getElementById('hero-shop-count').textContent = `${shopData.unboughtItems.length} item siap dibeli`;

  document.querySelectorAll('.strat-btn').forEach(btn => {
    if (btn.dataset.strat === state.autoStrategy) {
      btn.classList.add('bg-terra-50', 'border-terra-500', 'text-terra-600');
      btn.classList.remove('bg-cream', 'border-[#EDE8E0]', 'text-ink-700');
    } else {
      btn.classList.remove('bg-terra-50', 'border-terra-500', 'text-terra-600');
      btn.classList.add('bg-cream', 'border-[#EDE8E0]', 'text-ink-700');
    }
  });

  const avoidedStr = state.settings.avoided.length > 0 ? `Bebas: ${state.settings.avoided.join(', ')}` : 'Tanpa pantangan';
  document.getElementById('auto-rules-summary').textContent =
    `${state.settings.portionCount} dewasa • ${avoidedStr} • Maks ${formatShortRp(budgetCap)}`;
  document.getElementById('plan-days-badge').textContent = `${state.mealPlan.length} Hari`;

  renderBatchPrepGuide();

  const container = document.getElementById('meal-plan-container');
  container.innerHTML = state.mealPlan.map((dayObj, dayIdx) => {
    const dishes = dayObj.recipeIds.map(id => state.recipes.find(r => r.id === id)).filter(Boolean);
    return `
      <div class="bg-sage-100 rounded-2xl p-3.5 sm:p-4 space-y-2.5 border border-sage-200">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <div class="bg-white rounded-2xl w-12 h-12 flex flex-col items-center justify-center shadow-2xs shrink-0">
              <span class="text-[10px] font-bold text-terra-500">${dayObj.day}</span>
              <span class="text-base font-extrabold text-ink-900 leading-tight">${dayObj.dateNum}</span>
            </div>
            <div>
              <span class="text-xs font-extrabold text-ink-700">${dishes.length} hidangan</span>
              ${dayObj.isBatchLeftover ? `<span class="block text-[10px] font-bold text-sage-700">🍱 Porsi Batch dari hari sebelumnya</span>` : ''}
            </div>
          </div>
          <span class="text-[11px] font-semibold text-ink-500">Ketuk untuk resep</span>
        </div>

        <div class="space-y-2.5">
          ${dishes.map((dish, dishPos) => {
            const matchedIngs = dish.ingredients.filter(ing => {
              const st = findMatchingStok(ing.name);
              return st && st.qty > 0 && st.status !== 'Habis';
            }).length;
            const estCost = Math.round(getRecipeEstCost(dish));

            return `
              <div class="bg-white rounded-2xl p-3 border border-[#EDE8E0] hover:border-terra-200 transition space-y-2.5">
                <div onclick="openRecipeModal('${dish.id}')" class="flex items-center justify-between gap-3 cursor-pointer">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-12 h-12 rounded-2xl bg-cream flex items-center justify-center text-2xl shrink-0">
                      ${dish.emoji}
                    </div>
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <p class="text-[10px] font-extrabold uppercase tracking-wider text-terra-500">${dish.category}</p>
                        ${dish.isAI ? `<span class="text-[9px] font-extrabold bg-terra-50 text-terra-600 px-1.5 py-0.2 rounded">✨ AI</span>` : ''}
                      </div>
                      <h4 class="text-sm font-extrabold text-ink-900 truncate">${dish.title}</h4>
                      <div class="flex items-center gap-2 text-[11px] text-ink-400 mt-0.5 flex-wrap">
                        <span>⏱ ${dish.time} mnt</span>
                        <span>👤 ${state.settings.portionCount} porsi</span>
                        <span>~${formatShortRp(estCost)}</span>
                        <span class="text-sage-700 font-bold">🧊 ${matchedIngs}/${dish.ingredients.length} stok siap</span>
                      </div>
                    </div>
                  </div>
                  <span class="text-ink-400 text-sm font-bold shrink-0">›</span>
                </div>

                <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#F4F1EB] flex-wrap">
                  <button onclick="openRecipeModal('${dish.id}')" class="bg-peach-100 hover:bg-peach-200 text-terra-600 text-[11px] font-extrabold px-2.5 py-1 rounded-xl transition">
                    👨‍🍳 Cara Masak
                  </button>
                  <button onclick="swapSingleDish(${dayIdx}, ${dishPos})" class="bg-cream hover:bg-peach-100 text-ink-700 text-[11px] font-bold px-2.5 py-1 rounded-xl transition">
                    🔄 Ganti
                  </button>
                  <button onclick="markRecipeAsCooked('${dish.id}')" class="bg-sage-100 hover:bg-sage-200 text-sage-700 text-[11px] font-extrabold px-3 py-1 rounded-xl transition">
                    ✓ Sudah Dimasak
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function setShopFilter(f) {
  state.shopFilter = f;
  saveState();
  renderBelanja();
}

function renderBelanja() {
  const shopData = computeAutoShoppingData();

  document.querySelectorAll('.shop-filter-btn').forEach(btn => {
    if (btn.dataset.shopFilter === state.shopFilter) {
      btn.classList.add('border-terra-500', 'bg-terra-50', 'text-terra-600');
      btn.classList.remove('border-[#EDE8E0]', 'bg-white', 'text-ink-700');
    } else {
      btn.classList.remove('border-terra-500', 'bg-terra-50', 'text-terra-600');
      btn.classList.add('border-[#EDE8E0]', 'bg-white', 'text-ink-700');
    }
  });

  const boughtCount = shopData.toBuyItems.filter(i => i.bought).length;
  const totalBuyCount = shopData.toBuyItems.length;
  const coveredCount = shopData.items.filter(i => i.fullyCovered).length;

  document.getElementById('shop-ring-count').textContent = `${boughtCount}/${totalBuyCount}`;
  document.getElementById('shop-total-rp').textContent = formatRp(shopData.totalEstimatedCost);
  document.getElementById('shop-subtitle-count').textContent =
    `${shopData.unboughtItems.length} item belum dibeli • ${coveredCount} bahan sudah ada di stok`;

  const saveBtn = document.getElementById('btn-save-bought-to-stok');
  if (boughtCount > 0) saveBtn.classList.remove('hidden');
  else saveBtn.classList.add('hidden');

  const query = (document.getElementById('shop-search-input')?.value || '').toLowerCase().trim();
  const filtered = shopData.items.filter(item => {
    const matchTab =
      state.shopFilter === 'to_buy' ? (!item.fullyCovered && !item.bought) :
      state.shopFilter === 'covered' ? (item.fullyCovered || item.availableQty > 0) : true;
    const matchQ = !query || item.name.toLowerCase().includes(query);
    return matchTab && matchQ;
  });

  const container = document.getElementById('shopping-groups-container');
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl p-8 text-center border border-[#EDE8E0] space-y-2">
        <div class="text-3xl">🎉</div>
        <p class="text-sm font-extrabold text-ink-900">Tidak ada item di filter ini</p>
        <p class="text-xs text-ink-500">Semua kebutuhanmu sudah tercukupi oleh stok dapur DapurAliza.</p>
      </div>
    `;
    return;
  }

  const groups = {};
  filtered.forEach(item => {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
  });

  container.innerHTML = Object.entries(groups).map(([cat, items]) => {
    const doneInCat = items.filter(i => i.bought || i.fullyCovered).length;
    return `
      <div class="bg-sage-100 rounded-2xl p-3.5 sm:p-4 space-y-2.5 border border-sage-200">
        <div class="flex items-center justify-between px-1">
          <span class="text-sm font-extrabold text-ink-900">⌄ ${cat}</span>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-ink-500">${doneInCat}/${items.length}</span>
            <button onclick="markCategoryShopBought('${cat}')" class="bg-terra-100 hover:bg-terra-200 text-terra-600 text-[11px] font-extrabold px-2.5 py-1 rounded-full transition">
              Tandai semua
            </button>
          </div>
        </div>

        <div class="space-y-2">
          ${items.map(item => `
            <div class="bg-white rounded-2xl p-3 flex items-center justify-between gap-2.5 border border-[#EDE8E0] transition ${(item.bought || item.fullyCovered) ? 'opacity-80' : ''}">
              <div class="flex items-center gap-3 min-w-0 flex-1">
                <button onclick="toggleShopBought('${item.id}', ${item.fullyCovered})" class="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition ${(item.bought || item.fullyCovered) ? 'bg-sage-600 border-sage-600 text-white' : 'border-[#CFC8BD] bg-white text-transparent'}">
                  ✓
                </button>

                <div class="w-9 h-9 rounded-xl bg-cream flex items-center justify-center text-lg shrink-0">
                  ${item.emoji}
                </div>

                <div class="min-w-0 flex-1">
                  <p class="text-sm font-extrabold text-ink-900 ${(item.bought || item.fullyCovered) ? 'line-through text-ink-400' : ''}">${item.name}</p>
                  ${item.isManual ? `
                    <p class="text-[11px] text-ink-400">${item.unit}</p>
                  ` : item.fullyCovered ? `
                    <span class="inline-block mt-0.5 bg-sage-100 text-sage-700 text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                      ✓ Ada di ${item.stokLocation} (${item.availableQty} ${item.unit}) • Rp 0
                    </span>
                  ` : `
                    <p class="text-[11px] text-ink-500">
                      Butuh beli: <b>${item.netToBuyQty} ${item.unit}</b>
                      ${item.availableQty > 0 ? `<span class="text-sage-700 font-semibold"> (Ada di ${item.stokLocation} ${item.availableQty} ${item.unit})</span>` : ''}
                    </p>
                  `}
                </div>
              </div>

              <div class="text-right shrink-0 space-y-1">
                ${item.fullyCovered ? `
                  <span class="bg-sage-100 text-sage-700 text-[10px] font-extrabold px-2.5 py-1 rounded-full">Rp 0</span>
                ` : `
                  <p class="text-xs font-extrabold text-ink-900">~${formatRp(item.estPrice)}</p>
                  <a href="https://shopee.co.id/search?keyword=${encodeURIComponent(item.name)}" target="_blank" rel="noopener noreferrer" class="inline-block bg-terra-50 text-terra-600 text-[10px] font-extrabold px-2 py-0.5 rounded-full hover:bg-terra-100">Shopee ›</a>
                `}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function toggleShopBought(itemId, isFullyCovered) {
  if (isFullyCovered) {
    showToast('Bahan ini sudah tercukupi dari Stok Dapur!', '🧊');
    return;
  }
  state.boughtMap[itemId] = !state.boughtMap[itemId];
  saveState();
  renderAll();
}

function markCategoryShopBought(cat) {
  const shopData = computeAutoShoppingData();
  shopData.items.forEach(item => {
    if (item.category === cat && !item.fullyCovered) state.boughtMap[item.id] = true;
  });
  saveState();
  renderAll();
  showToast(`Semua ${cat} ditandai sudah dibeli`);
}

function saveBoughtItemsToStok() {
  const shopData = computeAutoShoppingData();
  const bought = shopData.toBuyItems.filter(i => i.bought);
  if (bought.length === 0) return;

  bought.forEach(item => {
    const existing = findMatchingStok(item.name);
    if (existing) {
      existing.qty = Math.round((existing.qty + item.netToBuyQty) * 10) / 10;
      existing.status = 'Tersedia';
    } else {
      const loc = (item.category === 'Sayur' || item.category === 'Protein & Lauk') ? 'Kulkas' : 'Lemari Dapur';
      state.stok.unshift({
        id: 'st_' + Date.now() + Math.random().toString(16).slice(2, 6),
        emoji: item.emoji,
        name: item.name,
        location: loc,
        category: item.category,
        qty: item.netToBuyQty,
        unit: item.unit,
        status: 'Tersedia',
        note: 'Baru dibeli dari Daftar Belanja'
      });
    }
    delete state.boughtMap[item.id];
    if (item.isManual) {
      state.manualShopping = state.manualShopping.filter(m => m.id !== item.id);
    }
  });

  saveState();
  renderAll();
  showToast(`${bought.length} belanjaan berhasil masuk ke Stok Dapur!`, '📥');
}

// ---------- RECIPES & AI CHEF ----------
function setRecipeFilter(f) {
  state.recipeFilter = f;
  saveState();
  renderRecipes();
}

function renderRecipes() {
  document.querySelectorAll('.rec-filter-btn').forEach(btn => {
    if (btn.dataset.recFilter === state.recipeFilter) {
      btn.classList.add('border-terra-500', 'bg-terra-50', 'text-terra-600');
      btn.classList.remove('border-[#EDE8E0]', 'bg-white', 'text-ink-700');
    } else {
      btn.classList.remove('border-terra-500', 'bg-terra-50', 'text-terra-600');
      btn.classList.add('border-[#EDE8E0]', 'bg-white', 'text-ink-700');
    }
  });

  const planIds = new Set(state.mealPlan.flatMap(d => d.recipeIds));
  const query = (document.getElementById('recipe-search-input')?.value || '').toLowerCase().trim();
  const filtered = state.recipes.filter(r => {
    const matchCat =
      state.recipeFilter === 'Semua' ||
      (state.recipeFilter === 'Favorit' && r.favorite) ||
      (state.recipeFilter === 'Resep AI' && r.isAI) ||
      r.category === state.recipeFilter;

    const matchQ = !query || r.title.toLowerCase().includes(query) || r.ingredients.some(i => i.name.toLowerCase().includes(query));
    return matchCat && matchQ;
  });

  document.getElementById('recipe-total-label').textContent = `(${filtered.length} resep)`;

  const grid = document.getElementById('recipes-grid');
  grid.innerHTML = filtered.map(r => {
    const matchedCount = r.ingredients.filter(ing => {
      const st = findMatchingStok(ing.name);
      return st && st.qty > 0 && st.status !== 'Habis';
    }).length;
    const inPlan = planIds.has(r.id) || r.fromPlan;

    return `
      <div onclick="openRecipeModal('${r.id}')" class="bg-sage-100 rounded-2xl overflow-hidden border border-sage-200 flex flex-col justify-between cursor-pointer hover:shadow-xs transition">
        <div>
          <div class="h-28 bg-gradient-to-br from-peach-100 to-[#F3E2CC] relative flex items-center justify-center">
            <span class="text-5xl select-none">${r.emoji}</span>
            <div class="absolute bottom-2 left-2.5 flex items-center gap-1 flex-wrap">
              ${inPlan ? `<span class="bg-white/95 text-terra-600 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-2xs">Dari rencana</span>` : `<span class="bg-white/90 text-ink-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">${r.category}</span>`}
              ${r.isAI ? `<span class="bg-ink-900 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full">✨ AI</span>` : ''}
            </div>
            <button onclick="event.stopPropagation(); toggleRecipeFav('${r.id}')" class="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-sm shadow-2xs">
              ${r.favorite ? '❤️' : '🤍'}
            </button>
          </div>
          <div class="p-3.5 space-y-1.5">
            <h3 class="text-sm font-extrabold text-ink-900 leading-snug line-clamp-2">${r.title}</h3>
            <div class="flex items-center justify-between text-[11px] text-ink-500 pt-1">
              <span>⏱ ${r.time} mnt</span>
              <span class="text-sage-700 font-extrabold">${matchedCount}/${r.ingredients.length} bahan siap</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function toggleRecipeFav(id) {
  const rec = state.recipes.find(r => r.id === id);
  if (rec) {
    rec.favorite = !rec.favorite;
    saveState();
    renderRecipes();
  }
}

function openAiRecipeModal(mode = 'stock') {
  const modal = document.getElementById('modal-ai-recipe');
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  const useFirst = state.stok.filter(s => s.status === 'Pakai Dulu' && s.qty > 0).map(s => s.name);
  const avail = state.stok.filter(s => s.status === 'Tersedia' && s.qty > 0).map(s => s.name);
  const previewNames = [...useFirst, ...avail].slice(0, 5).join(', ');
  document.getElementById('ai-stok-preview').textContent = previewNames
    ? `Stok aktif: ${previewNames}...`
    : 'Belum ada stok tercatat.';

  if (mode === 'perishable') {
    document.getElementById('ai-custom-prompt').value = `Buatkan resep masakan rumahan gurih menggunakan bahan yang harus segera dipakai dulu: ${useFirst.join(', ') || 'bayam, daun bawang, dan tahu putih di kulkas'}`;
    generateAiRecipesCustom();
  } else if (mode === 'stock') {
    generateAiRecipesFromStok();
  }
}

function setAiPromptChip(txt) {
  document.getElementById('ai-custom-prompt').value = txt;
}

async function generateAiRecipesFromStok() {
  const useFirst = state.stok.filter(s => s.status === 'Pakai Dulu' && s.qty > 0).map(s => `${s.name} (${s.qty} ${s.unit})`);
  const avail = state.stok.filter(s => s.status === 'Tersedia' && s.qty > 0).map(s => `${s.name} (${s.qty} ${s.unit})`);
  const prompt = `Racik 2 resep masakan rumahan Indonesia yang lezat dan praktis dari stok dapur berikut:
Prioritas Pakai Dulu: ${useFirst.join(', ') || 'tidak ada'}.
Stok Tersedia: ${avail.join(', ')}.`;
  await executeAiRecipeGeneration(prompt);
}

async function generateAiRecipesCustom() {
  const userText = document.getElementById('ai-custom-prompt').value.trim();
  if (!userText) {
    showToast('Tulis ide masakan dulu ya!', '✍️');
    return;
  }
  await executeAiRecipeGeneration(`Buatkan 2 resep masakan Indonesia sesuai permintaan ini: "${userText}"`);
}

async function executeAiRecipeGeneration(basePrompt) {
  const loadingEl = document.getElementById('ai-recipe-loading');
  const resultsEl = document.getElementById('ai-recipe-results');
  loadingEl.classList.remove('hidden');
  resultsEl.innerHTML = '';

  const tools = state.settings.appliances.filter(a => a.active).map(a => a.name).join(', ');
  const avoided = state.settings.avoided.join(', ') || 'tidak ada';

  const fullPrompt = `${basePrompt}
Profil Dapur Pengguna DapurAliza:
- Peralatan tersedia: ${tools}
- Bahan/Alergi yang 100% DIHINDARI (jangan dipakai sama sekali): ${avoided}
- Porsi dasar: 1 porsi dewasa
- Berikan langkah memasak yang dibagi menjadi tahap Persiapan dan Cara Memasak beserta tips simpan meal prep di kulkas/thinwall.`;

  const payload = {
    contents: [{ parts: [{ text: fullPrompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            emoji: { type: "STRING" },
            title: { type: "STRING" },
            category: { type: "STRING" },
            time: { type: "NUMBER" },
            batchFriendly: { type: "BOOLEAN" },
            prepNote: { type: "STRING" },
            storageTip: { type: "STRING" },
            ingredients: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  name: { type: "STRING" },
                  qty: { type: "NUMBER" },
                  unit: { type: "STRING" },
                  category: { type: "STRING" },
                  pricePerUnit: { type: "NUMBER" }
                },
                required: ["name", "qty", "unit", "category", "pricePerUnit"]
              }
            },
            steps: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  phase: { type: "STRING" },
                  title: { type: "STRING" },
                  minutes: { type: "NUMBER" },
                  text: { type: "STRING" },
                  detail: { type: "STRING" }
                },
                required: ["phase", "title", "minutes", "text", "detail"]
              }
            }
          },
          required: ["emoji", "title", "category", "time", "batchFriendly", "prepNote", "storageTip", "ingredients", "steps"]
        }
      }
    }
  };

  try {
    const raw = await callGeminiAPI(payload, 2);
    const generatedList = JSON.parse(raw);
    loadingEl.classList.add('hidden');
    renderAiRecipeSuggestions(generatedList);
  } catch (err) {
    loadingEl.classList.add('hidden');
    renderAiRecipeSuggestions(buildLocalSmartStockRecipes());
    showToast('Menampilkan racikan resep cerdas berbasis stok kulkasmu!', '👩‍🍳');
  }
}

function buildLocalSmartStockRecipes() {
  return [
    {
      emoji: '🍲',
      title: 'Tahu Bayam Siram Bawang Putih',
      category: 'Lauk Utama',
      time: 12,
      batchFriendly: false,
      prepNote: 'Potong dadu tahu putih dan petik daun bayam segar.',
      storageTip: 'Paling nikmat dimakan hangat segera setelah dimasak.',
      ingredients: [
        { name: 'Tahu Putih', qty: 3, unit: 'potong', category: 'Protein & Lauk', pricePerUnit: 1000 },
        { name: 'Bayam Hijau', qty: 1, unit: 'ikat', category: 'Sayur', pricePerUnit: 3500 },
        { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
        { name: 'Kecap Manis', qty: 10, unit: 'ml', category: 'Bumbu Dapur', pricePerUnit: 25 }
      ],
      steps: [
        { phase: 'Persiapan', title: 'Potong Tahu & Petik Bayam', minutes: 4, text: 'Potong dadu tahu putih dan cuci bersih daun bayam.', detail: 'Keringkan permukaan tahu dengan tisu dapur agar saat ditumis di teflon tidak meletup.' },
        { phase: 'Cara Memasak', title: 'Tumis Bawang, Tahu & Bayam', minutes: 8, text: 'Tumis bawang putih cincang hingga wangi, masukkan tahu hingga berkulit, tuang 80 ml air, kecap manis, lalu daun bayam 1 menit.', detail: 'Daun bayam cepat layu oleh uap panas, jadi masukkan paling akhir sebelum kompor dimatikan.' }
      ]
    },
    {
      emoji: '🍗',
      title: 'Ayam Suwir Daun Bawang Gurih',
      category: 'Lauk Utama',
      time: 18,
      batchFriendly: true,
      prepNote: 'Rebus atau kukus ayam fillet lalu suwir serat memanjang.',
      storageTip: 'Simpan di thinwall kulkas hingga 3 hari; cocok untuk isian nasi hangat atau bekal.',
      ingredients: [
        { name: 'Ayam Fillet / Potong', qty: 200, unit: 'g', category: 'Protein & Lauk', pricePerUnit: 40 },
        { name: 'Daun Bawang', qty: 2, unit: 'batang', category: 'Sayur', pricePerUnit: 500 },
        { name: 'Bawang Merah', qty: 20, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 },
        { name: 'Bawang Putih', qty: 15, unit: 'g', category: 'Bumbu Dapur', pricePerUnit: 40 }
      ],
      steps: [
        { phase: 'Persiapan', title: 'Kukus & Suwir Ayam Fillet', minutes: 10, text: 'Kukus dada ayam selama 10 menit hingga matang, angkat dan suwir dengan garpu.', detail: 'Menyuwir ayam saat masih hangat jauh lebih mudah dan seratnya lebih lembut.' },
        { phase: 'Cara Memasak', title: 'Tumis Harum Tanpa Pedas', minutes: 8, text: 'Tumis irisan bawang merah dan bawang putih hingga harum, masukkan ayam suwir, garam, kaldu jamur, dan irisan daun bawang.', detail: 'Tambahkan 2 sdm air kaldu kukusan ayam agar suwiran ayam tetap lembap dan gurih meresap.' }
      ]
    }
  ];
}

function renderAiRecipeSuggestions(list) {
  window._lastAiSuggestions = list;
  const resultsEl = document.getElementById('ai-recipe-results');
  resultsEl.innerHTML = list.map((r, idx) => `
    <div class="bg-sage-100 rounded-2xl p-4 border border-sage-200 space-y-2.5">
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <span class="text-3xl">${r.emoji || '🍲'}</span>
          <div>
            <span class="text-[10px] font-extrabold uppercase text-terra-600 bg-white px-2 py-0.5 rounded-full">${r.category} • ⏱ ${r.time} mnt</span>
            <h4 class="text-sm font-extrabold text-ink-900 mt-0.5">${r.title}</h4>
          </div>
        </div>
      </div>
      <p class="text-xs text-ink-700"><b>Bahan:</b> ${r.ingredients.map(i => `${i.name} (${i.qty} ${i.unit})`).join(', ')}</p>
      <p class="text-[11px] text-ink-700 bg-white rounded-xl p-2.5"><b>Cara Masak:</b> ${r.steps.map(s => s.text).join(' → ')}</p>
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button onclick="saveAiSuggestionToCollection(${idx}, false)" class="bg-white hover:bg-cream border border-[#EDE8E0] text-ink-900 text-xs font-extrabold py-2 rounded-xl transition">
          ❤️ Simpan ke Resepku
        </button>
        <button onclick="saveAiSuggestionToCollection(${idx}, true)" class="bg-terra-500 hover:bg-terra-600 text-white text-xs font-extrabold py-2 rounded-xl transition">
          + Masukkan ke Rencana
        </button>
      </div>
    </div>
  `).join('');
}

function saveAiSuggestionToCollection(idx, addToPlan) {
  const item = window._lastAiSuggestions?.[idx];
  if (!item) return;

  const newRec = {
    ...item,
    id: 'ai_' + Date.now() + '_' + idx,
    appliances: ['Kompor', 'Wajan', 'Teflon'],
    isAI: true,
    favorite: true,
    fromPlan: addToPlan
  };

  state.recipes.unshift(newRec);

  if (addToPlan && state.mealPlan.length > 0) {
    state.mealPlan[0].recipeIds.push(newRec.id);
    state.mealPlan[0].isBatchLeftover = false;
  }

  saveState();
  renderAll();
  closeModal('modal-ai-recipe');
  showToast(addToPlan ? `"${newRec.title}" disimpan & ditambahkan ke Rencana Harian!` : `"${newRec.title}" tersimpan di Resepku!`, '✨');
}

// ---------- INTERACTIVE RECIPE MODAL ----------
function openRecipeModal(recipeId) {
  const r = state.recipes.find(item => item.id === recipeId);
  if (!r) return;
  window._currentModalRecipeId = recipeId;
  renderRecipeModalContent(r);
  const modal = document.getElementById('modal-recipe');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function setModalPortionMult(m) {
  state.modalPortionMult = m;
  const r = state.recipes.find(item => item.id === window._currentModalRecipeId);
  if (r) renderRecipeModalContent(r);
}

function renderRecipeModalContent(r) {
  const mult = state.modalPortionMult || 1;
  const estCost = Math.round(getRecipeEstCost(r, mult));
  const body = document.getElementById('modal-recipe-body');
  const chatMsgs = state.aiChatHistoryMap[r.id] || [];

  body.innerHTML = `
    <div class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-3">
        <div class="w-14 h-14 rounded-2xl bg-peach-100 flex items-center justify-center text-3xl shrink-0">${r.emoji}</div>
        <div>
          <span class="text-[10px] font-extrabold uppercase text-terra-600 bg-terra-50 px-2 py-0.5 rounded-md">${r.category}</span>
          <h3 class="text-lg font-extrabold text-ink-900 mt-0.5">${r.title}</h3>
          <p class="text-xs text-ink-500">⏱ ${r.time} mnt • Est. ~${formatRp(estCost)}</p>
        </div>
      </div>
      <button onclick="closeModal('modal-recipe')" class="w-8 h-8 rounded-full bg-cream flex items-center justify-center text-ink-700 font-bold shrink-0">✕</button>
    </div>

    <div class="flex items-center justify-between bg-cream p-2 rounded-2xl border border-[#EDE8E0] gap-1">
      <span class="text-xs font-extrabold text-ink-700 pl-2 shrink-0">Skala Porsi:</span>
      <div class="flex gap-1 overflow-x-auto no-scrollbar">
        ${[1, 2, 3].map(p => `
          <button onclick="setModalPortionMult(${p})" class="px-3 py-1 rounded-xl text-xs font-extrabold transition shrink-0 ${mult === p ? 'bg-terra-500 text-white' : 'bg-white text-ink-700'}">
            ${p === 3 ? '3 Porsi Batch' : p + ' Porsi'}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="bg-sage-50 rounded-2xl p-3.5 space-y-2 border border-sage-200">
      <p class="text-xs font-extrabold text-ink-900">Takaran Bahan & Cek Stok Dapur:</p>
      <div class="space-y-1.5">
        ${r.ingredients.map(ing => {
          const needQty = Math.ceil(ing.qty * mult * 10) / 10;
          const st = findMatchingStok(ing.name);
          const hasEnough = st && st.status !== 'Habis' && st.qty >= needQty;
          const hasPartial = st && st.status !== 'Habis' && st.qty > 0 && st.qty < needQty;

          return `
            <div class="bg-white rounded-xl px-3 py-2 flex items-center justify-between text-xs">
              <div>
                <span class="font-bold text-ink-900">${ing.name}</span>
                <span class="text-ink-500 ml-1">(${needQty} ${ing.unit})</span>
              </div>
              ${hasEnough
                ? `<span class="text-sage-700 font-extrabold">✓ Ada di ${st.location}</span>`
                : hasPartial
                  ? `<span class="text-amber-700 font-extrabold">Ada ${st.qty} ${st.unit}</span>`
                  : `<span class="text-terra-600 font-extrabold">Perlu beli</span>`
              }
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="space-y-2">
      <p class="text-xs font-extrabold text-ink-900">Mode Memasak Interaktif (Persiapan & Cara Memasak):</p>
      <div class="space-y-2.5">
        ${r.steps.map((st, sIdx) => {
          const stepKey = `${r.id}_${sIdx}`;
          const isDone = Boolean(state.checkedStepsMap[stepKey]);
          const aiNote = state.aiStepNotesMap[stepKey];
          const timerObj = activeTimers[stepKey];
          const timerLabel = timerObj
            ? `⏳ ${Math.floor(timerObj.left / 60)}:${String(timerObj.left % 60).padStart(2, '0')}`
            : `⏱️ Timer ${st.minutes || 5} mnt`;

          return `
            <div class="bg-cream rounded-2xl p-3 border ${isDone ? 'border-sage-300 opacity-75' : 'border-[#EDE8E0]'} space-y-2">
              <div class="flex items-start gap-2.5">
                <button onclick="toggleStepDone('${r.id}', ${sIdx})" class="mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-bold transition ${isDone ? 'bg-sage-600 border-sage-600 text-white' : 'bg-white border-[#CFC8BD] text-ink-700'}">
                  ${isDone ? '✓' : sIdx + 1}
                </button>
                <div class="flex-1 min-w-0">
                  <span class="text-[10px] font-extrabold uppercase text-terra-600">${st.phase || 'Langkah'} • ${st.title || ''}</span>
                  <p class="text-xs text-ink-900 leading-relaxed mt-0.5 ${isDone ? 'line-through text-ink-400' : ''}">${st.text}</p>
                </div>
              </div>

              <div class="flex items-center gap-2 pl-8 flex-wrap">
                <button onclick="toggleStepTimer('${stepKey}', ${(st.minutes || 5) * 60})" class="bg-white border border-[#EDE8E0] hover:bg-peach-100 text-ink-900 text-[11px] font-bold px-2.5 py-1 rounded-xl transition">
                  ${timerLabel}
                </button>
                <button onclick="explainStepWithAI('${r.id}', ${sIdx})" class="bg-terra-50 border border-terra-200 hover:bg-terra-100 text-terra-600 text-[11px] font-extrabold px-2.5 py-1 rounded-xl transition">
                  💡 AI Jelaskan Detail Langkah
                </button>
              </div>

              ${aiNote ? `
                <div class="ml-8 bg-white rounded-xl p-2.5 border border-terra-200 text-[11px] text-ink-700 leading-relaxed">
                  <b class="text-terra-600">👩‍🍳 Tips Chef DapurAliza:</b> ${aiNote}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="bg-peach-100/80 rounded-2xl p-3 text-xs text-ink-700 flex items-start gap-2">
      <span>🍱</span>
      <span><b>Simpan Meal Prep:</b> ${r.storageTip || 'Simpan di wadah thinwall kedap udara di kulkas.'}</span>
    </div>

    <div class="bg-sage-100 rounded-2xl p-3.5 space-y-2.5 border border-sage-200">
      <p class="text-xs font-extrabold text-ink-900">👩‍🍳 Tanya AI Chef tentang Resep Ini</p>
      <div class="flex flex-wrap gap-1.5">
        <button onclick="askRecipeChefAI('${r.id}', 'Ganti bahan yang kosong di kulkasku pakai apa?')" class="text-[10px] font-bold bg-white hover:bg-peach-100 px-2.5 py-1 rounded-full border border-sage-200">Ganti bahan yang kosong?</button>
        <button onclick="askRecipeChefAI('${r.id}', 'Cara simpan biar awet 3 hari di kulkas?')" class="text-[10px] font-bold bg-white hover:bg-peach-100 px-2.5 py-1 rounded-full border border-sage-200">Cara simpan biar awet 3 hari?</button>
        <button onclick="askRecipeChefAI('${r.id}', 'Tips biar bumbu cepat meresap & gurih?')" class="text-[10px] font-bold bg-white hover:bg-peach-100 px-2.5 py-1 rounded-full border border-sage-200">Tips biar bumbu meresap?</button>
      </div>

      <div class="flex gap-1.5">
        <input id="chef-chat-input" type="text" placeholder="Tanya apa saja soal resep ini..." class="flex-1 bg-white border border-[#EDE8E0] rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-terra-500" />
        <button onclick="askRecipeChefAI('${r.id}')" class="bg-terra-500 text-white text-xs font-extrabold px-3 py-1.5 rounded-xl">Tanya</button>
      </div>

      ${chatMsgs.length > 0 ? `
        <div class="space-y-1.5 max-h-36 overflow-y-auto pt-1">
          ${chatMsgs.map(m => `
            <div class="bg-white rounded-xl p-2.5 text-[11px] text-ink-700 border border-sage-200">
              <p class="font-bold text-ink-900">Kamu: ${m.q}</p>
              <p class="mt-1 text-ink-700 leading-relaxed">👩‍🍳 ${m.a}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>

    <button onclick="markRecipeAsCooked('${r.id}')" class="w-full bg-sage-600 hover:bg-sage-700 text-white text-xs sm:text-sm font-extrabold py-3.5 rounded-2xl shadow-xs transition">
      ✓ Tandai Sudah Dimasak (Otomatis Potong Stok Dapur)
    </button>
  `;
}

function toggleStepDone(recipeId, sIdx) {
  const key = `${recipeId}_${sIdx}`;
  state.checkedStepsMap[key] = !state.checkedStepsMap[key];
  saveState();
  const r = state.recipes.find(item => item.id === recipeId);
  if (r) renderRecipeModalContent(r);
}

function toggleStepTimer(stepKey, totalSeconds) {
  if (activeTimers[stepKey]) {
    clearInterval(activeTimers[stepKey].interval);
    delete activeTimers[stepKey];
    const r = state.recipes.find(item => item.id === window._currentModalRecipeId);
    if (r) renderRecipeModalContent(r);
    return;
  }

  activeTimers[stepKey] = {
    left: totalSeconds,
    interval: setInterval(() => {
      if (!activeTimers[stepKey]) return;
      activeTimers[stepKey].left -= 1;
      if (activeTimers[stepKey].left <= 0) {
        clearInterval(activeTimers[stepKey].interval);
        delete activeTimers[stepKey];
        playTimerChime();
        showToast('⏰ Waktu langkah memasak selesai!', '⏰');
      }
      const r = state.recipes.find(item => item.id === window._currentModalRecipeId);
      if (r && !document.getElementById('modal-recipe').classList.contains('hidden')) {
        renderRecipeModalContent(r);
      }
    }, 1000)
  };

  const r = state.recipes.find(item => item.id === window._currentModalRecipeId);
  if (r) renderRecipeModalContent(r);
  showToast('Timer memasak dimulai!', '⏱️');
}

async function explainStepWithAI(recipeId, sIdx) {
  const r = state.recipes.find(item => item.id === recipeId);
  if (!r) return;
  const st = r.steps[sIdx];
  const key = `${recipeId}_${sIdx}`;

  state.aiStepNotesMap[key] = 'Sedang menyiapkan penjelasan detail...';
  renderRecipeModalContent(r);

  try {
    const prompt = `Jelaskan secara praktis dalam 2 kalimat untuk pemula tentang langkah memasak "${st.title}: ${st.text}" pada resep "${r.title}". Sebutkan besar api, ciri visual matang, dan tips rasa.`;
    const reply = await callGeminiAPI({ contents: [{ parts: [{ text: prompt }] }] }, 1);
    state.aiStepNotesMap[key] = reply.trim();
  } catch (e) {
    state.aiStepNotesMap[key] = st.detail || 'Gunakan api sedang agar bumbu matang merata dan aroma harum keluar tanpa gosong.';
  }
  saveState();
  renderRecipeModalContent(r);
}

async function askRecipeChefAI(recipeId, presetQ = null) {
  const r = state.recipes.find(item => item.id === recipeId);
  if (!r) return;
  const inputEl = document.getElementById('chef-chat-input');
  const question = presetQ || (inputEl ? inputEl.value.trim() : '');
  if (!question) return;
  if (inputEl) inputEl.value = '';

  if (!state.aiChatHistoryMap[recipeId]) state.aiChatHistoryMap[recipeId] = [];
  state.aiChatHistoryMap[recipeId].push({ q: question, a: 'AI Chef DapurAliza sedang berpikir...' });
  renderRecipeModalContent(r);

  const availStok = state.stok.filter(s => s.qty > 0 && s.status !== 'Habis').map(s => `${s.name} (${s.qty} ${s.unit})`).join(', ');
  const prompt = `Kamu Chef AI DapurAliza. Pengguna bertanya tentang resep "${r.title}" (bahan: ${r.ingredients.map(i => i.name).join(', ')}).
Stok dapur tersedia saat ini: ${availStok}.
Pantangan pengguna: ${state.settings.avoided.join(', ')}.
Pertanyaan pengguna: "${question}". Jawab singkat, ramah, dan praktis dalam bahasa Indonesia (maks 3 kalimat).`;

  let answer = '';
  try {
    answer = await callGeminiAPI({ contents: [{ parts: [{ text: prompt }] }] }, 1);
  } catch (e) {
    answer = `Untuk resep ${r.title}, kamu bisa memanfaatkan stok yang ada di kulkas (${availStok.split(',').slice(0, 3).join(', ')}). Simpan di wadah thinwall tertutup setelah suhu ruang agar tetap segar hingga 3 hari.`;
  }

  const hist = state.aiChatHistoryMap[recipeId];
  hist[hist.length - 1].a = answer.trim();
  saveState();
  renderRecipeModalContent(r);
}

function markRecipeAsCooked(recipeId) {
  const r = state.recipes.find(item => item.id === recipeId);
  if (!r) return;

  const mult = Number(state.settings.portionCount || 1);
  let deducted = 0;

  r.ingredients.forEach(ing => {
    const st = findMatchingStok(ing.name);
    if (st && st.qty > 0 && st.status !== 'Habis') {
      const used = Math.ceil(ing.qty * mult * 10) / 10;
      st.qty = Math.max(0, Math.round((st.qty - used) * 10) / 10);
      if (st.qty === 0) st.status = 'Habis';
      deducted++;
    }
  });

  closeModal('modal-recipe');
  saveState();
  renderAll();
  showToast(`"${r.title}" selesai dimasak! ${deducted} bahan otomatis dikurangi dari Stok.`, '🍳');
}

// ---------- STOK ----------
function setStokLoc(loc) {
  state.stokLocFilter = loc;
  saveState();
  renderStok();
}

function renderStok() {
  const availItems = state.stok.filter(s => s.status !== 'Habis' && s.qty > 0);
  const emptyItems = state.stok.filter(s => s.status === 'Habis' || s.qty <= 0);
  const useFirstItems = state.stok.filter(s => s.status === 'Pakai Dulu' && s.qty > 0);

  document.getElementById('stat-stok-avail').textContent = `✓ ${availItems.length} Tersedia`;
  document.getElementById('stat-stok-empty').textContent = `✕ ${emptyItems.length} Habis`;

  document.getElementById('loc-count-Semua').textContent = state.stok.length;
  document.getElementById('loc-count-Kulkas').textContent = state.stok.filter(s => s.location === 'Kulkas').length;
  document.getElementById('loc-count-Freezer').textContent = state.stok.filter(s => s.location === 'Freezer').length;
  document.getElementById('loc-count-Lemari').textContent = state.stok.filter(s => s.location === 'Lemari Dapur').length;

  document.querySelectorAll('.stok-loc-btn').forEach(btn => {
    if (btn.dataset.loc === state.stokLocFilter) {
      btn.classList.add('bg-terra-500', 'text-white', 'border-terra-500');
      btn.classList.remove('bg-white', 'text-ink-700', 'border-[#EDE8E0]');
    } else {
      btn.classList.remove('bg-terra-500', 'text-white', 'border-terra-500');
      btn.classList.add('bg-white', 'text-ink-700', 'border-[#EDE8E0]');
    }
  });

  const useFirstCard = document.getElementById('use-first-card');
  if (useFirstItems.length === 0) {
    useFirstCard.classList.add('hidden');
  } else {
    useFirstCard.classList.remove('hidden');
    document.getElementById('use-first-list').innerHTML = useFirstItems.map(item => `
      <span class="inline-flex items-center gap-1.5 bg-white border border-[#F5CBB6] px-3 py-1 rounded-full text-xs font-bold text-ink-900 shadow-2xs">
        <span>${item.emoji}</span>
        <span>${item.name}</span>
        <span class="text-[10px] text-terra-600">(${item.qty} ${item.unit})</span>
      </span>
    `).join('');
  }

  const query = (document.getElementById('stok-search-input')?.value || '').toLowerCase().trim();
  const filtered = state.stok.filter(item => {
    const matchLoc = state.stokLocFilter === 'Semua' || item.location === state.stokLocFilter;
    const matchQ = !query || item.name.toLowerCase().includes(query) || (item.note && item.note.toLowerCase().includes(query));
    return matchLoc && matchQ;
  });

  const container = document.getElementById('stok-groups-container');
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl p-8 text-center border border-[#EDE8E0] space-y-2">
        <div class="text-3xl">🧊</div>
        <p class="text-sm font-extrabold text-ink-900">Tidak ada stok di kategori ini</p>
        <p class="text-xs text-ink-500">Ketuk "+ Tambah Stok" untuk mencatat bahan di dapurmu.</p>
      </div>
    `;
    return;
  }

  const groupBy = state.stokLocFilter === 'Semua' ? 'location' : 'category';
  const groups = {};
  filtered.forEach(item => {
    const k = item[groupBy];
    if (!groups[k]) groups[k] = [];
    groups[k].push(item);
  });

  const icons = { 'Kulkas': '🧊', 'Freezer': '❄️', 'Lemari Dapur': '🗄️' };

  container.innerHTML = Object.entries(groups).map(([title, items]) => `
    <div class="bg-sage-100 rounded-2xl p-3.5 sm:p-4 space-y-2.5 border border-sage-200">
      <div class="flex items-center justify-between px-1">
        <div class="flex items-center gap-2">
          <span class="text-base">${icons[title] || '📦'}</span>
          <h3 class="text-sm font-extrabold text-ink-900">${title}</h3>
        </div>
        <span class="bg-white text-sage-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full">${items.length} item</span>
      </div>

      <div class="space-y-2">
        ${items.map(item => {
          const isOut = item.status === 'Habis' || item.qty <= 0;
          const pillClass = {
            'Tersedia': 'bg-sage-100 text-sage-700 border-sage-300',
            'Pakai Dulu': 'bg-amber-100 text-amber-800 border-amber-300',
            'Habis': 'bg-red-100 text-red-700 border-red-200'
          };
          return `
            <div class="bg-white rounded-2xl p-3.5 border ${item.status === 'Pakai Dulu' ? 'border-amber-300' : 'border-[#EDE8E0]'} transition ${isOut ? 'opacity-75' : ''}">
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-start gap-3 min-w-0 flex-1">
                  <button onclick="toggleStokCheck('${item.id}')" class="mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition ${!isOut ? 'bg-sage-600 border-sage-600 text-white' : 'border-[#CFC8BD] bg-cream text-transparent'}">
                    ✓
                  </button>
                  <div class="w-10 h-10 rounded-2xl bg-cream flex items-center justify-center text-xl shrink-0">
                    ${item.emoji}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <h4 class="text-sm font-extrabold text-ink-900 ${isOut ? 'line-through text-ink-400' : ''}">${item.name}</h4>
                      <span class="text-[10px] font-bold bg-cream text-ink-500 px-2 py-0.5 rounded-md">${item.location}</span>
                    </div>
                    <p class="text-[11px] text-ink-400 truncate mt-0.5">${item.note || item.category}</p>
                  </div>
                </div>

                <div class="flex items-center gap-1 bg-cream rounded-xl p-1 border border-[#EDE8E0] shrink-0">
                  <button onclick="stepStokQty('${item.id}', -1)" class="w-6 h-6 rounded-lg bg-white text-ink-900 font-extrabold text-sm flex items-center justify-center hover:bg-peach-100 active:scale-90">−</button>
                  <span class="px-1.5 text-xs font-extrabold text-ink-900 min-w-[48px] text-center">${item.qty} ${item.unit}</span>
                  <button onclick="stepStokQty('${item.id}', 1)" class="w-6 h-6 rounded-lg bg-white text-ink-900 font-extrabold text-sm flex items-center justify-center hover:bg-peach-100 active:scale-90">+</button>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-[#F4F1EB] flex-wrap">
                <div class="flex items-center gap-1">
                  ${['Tersedia', 'Pakai Dulu', 'Habis'].map(st => `
                    <button onclick="setStokItemStatus('${item.id}', '${st}')" class="text-[10px] font-extrabold px-2.5 py-1 rounded-full border transition ${item.status === st ? pillClass[st] : 'border-transparent text-ink-400 hover:bg-cream'}">
                      ${st === 'Pakai Dulu' ? '⚠️ Pakai Dulu' : st}
                    </button>
                  `).join('')}
                </div>

                <div class="flex items-center gap-1.5">
                  ${isOut ? `
                    <button onclick="addEmptyStokToShopping('${item.id}')" class="bg-terra-500 hover:bg-terra-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-xl">
                      + Belanja
                    </button>
                  ` : ''}
                  <button onclick="openStokModal('${item.id}')" class="text-xs bg-cream px-2 py-1 rounded-lg" title="Edit">✏️</button>
                  <button onclick="deleteStok('${item.id}')" class="text-xs bg-cream px-2 py-1 rounded-lg text-ink-400 hover:text-red-600" title="Hapus">🗑️</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}

function toggleStokCheck(id) {
  const item = state.stok.find(s => s.id === id);
  if (!item) return;
  if (item.status === 'Habis' || item.qty <= 0) {
    item.status = 'Tersedia';
    if (item.qty <= 0) item.qty = (item.unit === 'g' || item.unit === 'ml') ? 250 : 1;
    showToast(`${item.name} ditandai tersedia — daftar belanja otomatis diperbarui!`);
  } else {
    item.status = 'Habis';
    item.qty = 0;
    showToast(`${item.name} ditandai habis`, '⚠️');
  }
  saveState();
  renderAll();
}

function stepStokQty(id, dir) {
  const item = state.stok.find(s => s.id === id);
  if (!item) return;
  const step = (item.unit === 'g' || item.unit === 'ml') ? 50 : 1;
  item.qty = Math.max(0, Math.round((item.qty + dir * step) * 10) / 10);
  if (item.qty === 0) item.status = 'Habis';
  else if (item.status === 'Habis') item.status = 'Tersedia';
  saveState();
  renderAll();
}

function setStokItemStatus(id, st) {
  const item = state.stok.find(s => s.id === id);
  if (!item) return;
  item.status = st;
  if (st === 'Habis') item.qty = 0;
  else if (item.qty === 0) item.qty = (item.unit === 'g' || item.unit === 'ml') ? 200 : 1;
  saveState();
  renderAll();
  showToast(`Status ${item.name}: ${st}`);
}

function addEmptyStokToShopping(id) {
  const item = state.stok.find(s => s.id === id);
  if (!item) return;
  state.manualShopping.unshift({
    id: 'man_' + Date.now(),
    name: item.name,
    amount: item.unit === 'g' ? '250 g' : item.unit === 'ml' ? '1 liter' : `1 ${item.unit}`,
    price: 8000,
    category: item.category
  });
  saveState();
  renderAll();
  showToast(`${item.name} masuk ke Daftar Belanja!`, '🛒');
}

function deleteStok(id) {
  state.stok = state.stok.filter(s => s.id !== id);
  saveState();
  renderAll();
  showToast('Bahan dihapus dari stok', '🗑️');
}

// ---------- SETTINGS ----------
function renderPengaturan() {
  updateAccountUI();
  document.getElementById('cfg-portion-label').textContent = `${state.settings.portionCount} dewasa`;
  document.getElementById('cfg-portion').value = String(state.settings.portionCount);
  document.getElementById('cfg-budget').value = state.settings.weeklyBudget;
  document.getElementById('cfg-days').value = String(state.settings.planDays);
  document.getElementById('cfg-package').value = state.settings.menuPackage;
  if (document.getElementById('cfg-diet')) document.getElementById('cfg-diet').value = state.settings.dietType || 'Tanpa diet khusus';
  document.getElementById('cfg-style').value = state.settings.cookingStyle;

  document.getElementById('cfg-appliances-list').innerHTML = state.settings.appliances.map((app, idx) => `
    <button onclick="toggleAppTool(${idx})" class="px-3 py-1.5 rounded-full text-xs font-bold border transition ${app.active ? 'bg-sage-600 text-white border-sage-600' : 'bg-cream text-ink-500 border-[#EDE8E0]'}">
      ${app.active ? '✓ ' : ''}${app.name}
    </button>
  `).join('');

  document.getElementById('cfg-avoid-tags').innerHTML = state.settings.avoided.map((tag, idx) => `
    <span class="inline-flex items-center gap-1.5 bg-terra-50 text-terra-600 border border-terra-200 px-3 py-1 rounded-full text-xs font-bold">
      <span>${tag}</span>
      <button onclick="removeAvoidTag(${idx})" class="hover:text-red-700 font-extrabold">✕</button>
    </span>
  `).join('');
}

function saveSettingsFromUI() {
  state.settings.portionCount = parseInt(document.getElementById('cfg-portion').value) || 1;
  state.settings.weeklyBudget = parseInt(document.getElementById('cfg-budget').value) || 200000;
  state.settings.planDays = parseInt(document.getElementById('cfg-days').value) || 5;
  state.settings.menuPackage = document.getElementById('cfg-package').value;
  if (document.getElementById('cfg-diet')) state.settings.dietType = document.getElementById('cfg-diet').value;
  state.settings.cookingStyle = document.getElementById('cfg-style').value;

  runSmartMealPlanner(state.autoStrategy, true);
  showToast('Pengaturan DapurAliza disimpan & jadwal otomatis diperbarui!');
}

function toggleAppTool(idx) {
  state.settings.appliances[idx].active = !state.settings.appliances[idx].active;
  runSmartMealPlanner(state.autoStrategy, true);
  showToast('Peralatan dapur diperbarui');
}

function addAvoidTag() {
  const input = document.getElementById('cfg-avoid-input');
  const val = input.value.trim();
  if (!val) return;
  state.settings.avoided.push(val);
  input.value = '';
  runSmartMealPlanner(state.autoStrategy, true);
  showToast(`"${val}" ditambahkan ke pantangan — jadwal disusun ulang!`);
}

function removeAvoidTag(idx) {
  state.settings.avoided.splice(idx, 1);
  runSmartMealPlanner(state.autoStrategy, true);
  showToast('Pantangan dihapus');
}

// ---------- MODALS & BACKUP ----------
function openStokModal(editId = null) {
  const modal = document.getElementById('modal-stok');
  document.getElementById('stok-edit-id').value = editId || '';

  if (editId) {
    const item = state.stok.find(s => s.id === editId);
    if (item) {
      document.getElementById('modal-stok-title').textContent = 'Edit Stok Dapur';
      document.getElementById('stok-emoji').value = item.emoji;
      document.getElementById('stok-name').value = item.name;
      document.getElementById('stok-qty').value = item.qty;
      document.getElementById('stok-unit').value = item.unit;
      document.getElementById('stok-cat').value = item.category;
      document.getElementById('stok-note').value = item.note || '';
      document.querySelector(`input[name="stok-loc"][value="${item.location}"]`).checked = true;
      document.querySelector(`input[name="stok-status"][value="${item.status}"]`).checked = true;
    }
  } else {
    document.getElementById('modal-stok-title').textContent = 'Tambah Stok Dapur';
    document.getElementById('form-stok').reset();
    document.getElementById('stok-emoji').value = '🥬';
    document.getElementById('stok-qty').value = 1;
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function fillQuickStok(emoji, name, loc, cat, qty, unit) {
  document.getElementById('stok-emoji').value = emoji;
  document.getElementById('stok-name').value = name;
  document.getElementById('stok-cat').value = cat;
  document.getElementById('stok-qty').value = qty;
  document.getElementById('stok-unit').value = unit;
  document.querySelector(`input[name="stok-loc"][value="${loc}"]`).checked = true;
}

function saveStokForm(e) {
  e.preventDefault();
  const editId = document.getElementById('stok-edit-id').value;
  const emoji = document.getElementById('stok-emoji').value.trim() || '📦';
  const name = document.getElementById('stok-name').value.trim();
  const location = document.querySelector('input[name="stok-loc"]:checked').value;
  const qty = parseFloat(document.getElementById('stok-qty').value) || 0;
  const unit = document.getElementById('stok-unit').value;
  const category = document.getElementById('stok-cat').value;
  const status = document.querySelector('input[name="stok-status"]:checked').value;
  const note = document.getElementById('stok-note').value.trim();

  if (editId) {
    const idx = state.stok.findIndex(s => s.id === editId);
    if (idx > -1) {
      state.stok[idx] = { ...state.stok[idx], emoji, name, location, qty, unit, category, status, note };
      showToast(`${name} diperbarui!`);
    }
  } else {
    state.stok.unshift({ id: 'st_' + Date.now(), emoji, name, location, qty, unit, category, status, note });
    showToast(`${name} ditambahkan ke ${location}!`);
  }

  closeModal('modal-stok');
  saveState();
  renderAll();
}

function openAddManualShopModal() {
  const m = document.getElementById('modal-shop-manual');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function saveManualShopItem(e) {
  e.preventDefault();
  const name = document.getElementById('manual-shop-name').value.trim();
  const amount = document.getElementById('manual-shop-amount').value.trim();
  const price = parseInt(document.getElementById('manual-shop-price').value) || 0;
  const category = document.getElementById('manual-shop-cat').value;

  state.manualShopping.unshift({ id: 'man_' + Date.now(), name, amount, price, category });
  e.target.reset();
  closeModal('modal-shop-manual');
  saveState();
  renderAll();
  showToast(`${name} ditambahkan ke Daftar Belanja`);
}

function openCreateRecipeModal() {
  const m = document.getElementById('modal-create-recipe');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function saveCustomRecipe(e) {
  e.preventDefault();
  const emoji = document.getElementById('new-rec-emoji').value.trim() || '🍲';
  const title = document.getElementById('new-rec-title').value.trim();
  const category = document.getElementById('new-rec-cat').value;
  const time = parseInt(document.getElementById('new-rec-time').value) || 15;
  const rawIngs = document.getElementById('new-rec-ings').value.split(',').map(s => s.trim()).filter(Boolean);
  const stepText = document.getElementById('new-rec-steps').value.trim() || 'Tumis bumbu hingga harum, masukkan bahan utama dan masak hingga matang.';

  const ingredients = rawIngs.map(name => ({
    name,
    qty: 1,
    unit: 'porsi',
    category: category === 'Sayur' ? 'Sayur' : 'Protein & Lauk',
    pricePerUnit: 4500
  }));

  state.recipes.unshift({
    id: 'rc_' + Date.now(),
    emoji, title, category, time,
    appliances: ['Kompor', 'Wajan', 'Teflon'],
    batchFriendly: true,
    isAI: false,
    favorite: true,
    fromPlan: false,
    prepNote: 'Siapkan dan cuci bersih seluruh bahan utama.',
    storageTip: 'Simpan dalam wadah tertutup di kulkas.',
    steps: [{ phase: 'Cara Memasak', title: 'Masak Utama', minutes: time, text: stepText, detail: 'Sesuaikan tingkat kematangan dan koreksi rasa sebelum disajikan.' }],
    ingredients
  });

  e.target.reset();
  closeModal('modal-create-recipe');
  saveState();
  renderRecipes();
  showToast(`Resep "${title}" berhasil disimpan ke DapurAliza!`);
}

function exportBackupJSON() {
  const str = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
  const a = document.createElement('a');
  a.setAttribute('href', str);
  a.setAttribute('download', `DapurAliza_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('Backup JSON DapurAliza berhasil diunduh!', '📤');
}

function importBackupJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (parsed && Array.isArray(parsed.stok)) {
        state = parsed;
        window.state = state;
        saveState();
        renderAll();
        showToast('Backup berhasil dipulihkan!', '📥');
      }
    } catch (err) {
      showToast('File JSON tidak valid', '⚠️');
    }
  };
  reader.readAsText(file);
}

function openResetModal() {
  const m = document.getElementById('modal-reset');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function confirmResetAll() {
  state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  window.state = state;
  runSmartMealPlanner('use_stock', true);
  closeModal('modal-reset');
  switchTab('rencana');
  showToast('Data demo DapurAliza dikembalikan ke awal');
}

function closeModal(id) {
  const m = document.getElementById(id);
  m.classList.add('hidden');
  m.classList.remove('flex');
}

function switchTab(tabName) {
  state.activeTab = tabName;
  saveState();

  document.querySelectorAll('.tab-panel').forEach(el => el.classList.add('hidden'));
  const activeEl = document.getElementById(`tab-${tabName}`);
  if (activeEl) activeEl.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.nav === tabName;
    const pill = btn.querySelector('.nav-pill');
    if (active) {
      btn.classList.add('text-terra-500');
      btn.classList.remove('text-ink-400');
      pill.classList.add('bg-terra-100');
    } else {
      btn.classList.remove('text-terra-500');
      btn.classList.add('text-ink-400');
      pill.classList.remove('bg-terra-100');
    }
  });

  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
  renderRencana();
  renderBelanja();
  renderRecipes();
  renderStok();
  renderPengaturan();

  const shopData = computeAutoShoppingData();
  const dot = document.getElementById('nav-shop-badge');
  if (dot) dot.style.display = shopData.unboughtItems.length > 0 ? 'block' : 'none';
}

// ---------- INIT ----------
window.addEventListener('DOMContentLoaded', () => {
  if (!state.mealPlan || state.mealPlan.length === 0) {
    runSmartMealPlanner('use_stock', true);
  }
  switchTab(state.activeTab || 'rencana');
});
