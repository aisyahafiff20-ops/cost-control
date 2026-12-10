const SUPABASE_URL = "https://odyrkokficitapcgwzki.supabase.co";
const SUPABASE_KEY = "sb_publishable_jbDMljNibN1TG_s2AWx2pg_IMx0bomD";
const sb = (window.supabase && typeof window.supabase.createClient === "function")
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

const STORAGE_KEY = "cost_controll_app_state_v2";
const USERS_KEY = "cost_controll_users_v1";

const THEME_PALETTES = {
  ungu: {
    bg: "#fdf2f8",
    accent: "#7e22ce",
    hover: "#6b21a8",
    soft: "#f3e8ff",
    border: "#e9d5ff",
    text: "#2e1065"
  },
  lavender: {
    bg: "#eef2ff",
    accent: "#4f46e5",
    hover: "#4338ca",
    soft: "#e0e7ff",
    border: "#c7d2fe",
    text: "#1e1b4b"
  },
  hijau: {
    bg: "#ecfdf5",
    accent: "#059669",
    hover: "#047857",
    soft: "#d1fae5",
    border: "#a7f3d0",
    text: "#064e3b"
  },
  peach: {
    bg: "#fffbeb",
    accent: "#d97706",
    hover: "#b45309",
    soft: "#fef3c7",
    border: "#fde68a",
    text: "#78350f"
  }
};

let authMode = "LOGIN";
let currentMode = "KELUAR";
let currentViewFilter = "SELISIH";
let currentPorsi = 1;
let isUnlocked = false;
let selectedMenu = "";
let selectedBahanKeluar = "";
let selectedPengambil = "";
let selectedBahanMasuk = "";
let selectedPemasukan = "";

let state = {
  loggedInUser: "",
  umkmName: "",
  adminPass: "1234",
  tema: "ungu",
  recipes: [],
  staff: [],
  logs: []
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) {
    alert(msg);
    return;
  }
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

function formatTanggal(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatJam(dateObj = new Date()) {
  const hh = String(dateObj.getHours()).padStart(2, "0");
  const mm = String(dateObj.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("Gagal simpan state lokal:", err);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    state = {
      loggedInUser: parsed.loggedInUser || "",
      umkmName: parsed.umkmName || "",
      adminPass: parsed.adminPass || "1234",
      tema: THEME_PALETTES[parsed.tema] ? parsed.tema : "ungu",
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : []
    };
  } catch (err) {
    console.warn("Gagal baca state lokal:", err);
  }
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
  } catch (err) {
    return {};
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (err) {
    console.warn("Gagal simpan akun:", err);
  }
}

function applyTheme(tema) {
  const chosen = THEME_PALETTES[tema] ? tema : "ungu";
  const palette = THEME_PALETTES[chosen];
  state.tema = chosen;

  document.documentElement.setAttribute("data-tema", chosen);
  document.body.setAttribute("data-tema", chosen);

  [document.documentElement, document.body].forEach(el => {
    el.style.setProperty("--bg-page", palette.bg);
    el.style.setProperty("--accent", palette.accent);
    el.style.setProperty("--accent-hover", palette.hover);
    el.style.setProperty("--accent-soft", palette.soft);
    el.style.setProperty("--border-color", palette.border);
    el.style.setProperty("--text-main", palette.text);
  });

  document.querySelectorAll(".theme-picker .swatch").forEach(btn => {
    btn.classList.toggle("aktif", btn.getAttribute("data-tema") === chosen);
  });

  saveState();
}

function bindThemePicker() {
  document.querySelectorAll(".theme-picker .swatch").forEach(btn => {
    if (btn.dataset.themeBound === "true") return;
    btn.dataset.themeBound = "true";
    btn.addEventListener("click", () => {
      applyTheme(btn.getAttribute("data-tema"));
    });
  });
}

function setAuthMode(mode) {
  authMode = mode === "DAFTAR" ? "DAFTAR" : "LOGIN";
  const btnLogin = document.getElementById("btnModeLogin");
  const btnDaftar = document.getElementById("btnModeDaftar");
  const btnSubmit = document.getElementById("btnSubmitAuth");
  const subtitle = document.getElementById("authSubtitle");

  if (btnLogin) btnLogin.classList.toggle("active-keluar", authMode === "LOGIN");
  if (btnDaftar) btnDaftar.classList.toggle("active-keluar", authMode === "DAFTAR");
  if (btnSubmit) btnSubmit.textContent = authMode === "LOGIN" ? "Masuk ke Cost Controll" : "Daftar & Masuk";
  if (subtitle) {
    subtitle.textContent = authMode === "LOGIN"
      ? "Masuk dengan akun kamu dan isi identitas usaha."
      : "Buat akun baru dan isi identitas usaha.";
  }
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const user = (document.getElementById("authUser")?.value || "").trim();
  const pass = (document.getElementById("authPass")?.value || "").trim();
  const umkm = (document.getElementById("umkmNameInput")?.value || "").trim();

  if (!user || !pass || !umkm) {
    showToast("Lengkapi akun, password, dan identitas usaha.");
    return;
  }

  const users = getUsers();

  if (authMode === "DAFTAR") {
    if (users[user]) {
      showToast("Akun sudah terdaftar, silakan Login.");
      return;
    }
    users[user] = { pass, umkm };
    saveUsers(users);
  } else if (users[user] && users[user].pass !== pass) {
    showToast("Password akun salah.");
    return;
  } else if (!users[user]) {
    users[user] = { pass, umkm };
    saveUsers(users);
  }

  state.loggedInUser = user;
  state.umkmName = umkm;
  saveState();
  showAppScreen();
  loadFromSupabase();
}

function showAppScreen() {
  document.getElementById("authSection")?.classList.add("hidden");
  document.getElementById("appSection")?.classList.remove("hidden");

  const badge = document.getElementById("umkmBadgeDisplay");
  if (badge) badge.textContent = `Usaha: ${state.umkmName || "-"}`;

  const filterTgl = document.getElementById("filterTanggal");
  if (filterTgl && !filterTgl.value) {
    filterTgl.value = formatTanggal();
  }

  bindThemePicker();
  applyTheme(state.tema);
  syncPorsiButtons();
  renderAllChips();
  updateTodaySummary();
  renderRealtimeStock();
  switchTab("timbangan");
}

function logoutApp() {
  state.loggedInUser = "";
  isUnlocked = false;
  saveState();
  document.getElementById("appSection")?.classList.add("hidden");
  document.getElementById("authSection")?.classList.remove("hidden");
}

function switchTab(tabName) {
  ["timbangan", "audit", "resep"].forEach(name => {
    const el = document.getElementById(`tab-${name}`);
    if (el) el.classList.toggle("hidden", name !== tabName);
  });

  document.querySelectorAll(".nav-tabs .tab-btn").forEach(btn => {
    btn.classList.remove("active");
  });

  if (tabName === "timbangan") {
    document.querySelector(".nav-tabs .tab-btn")?.classList.add("active");
    updateTodaySummary();
    renderRealtimeStock();
  } else if (tabName === "audit") {
    document.getElementById("btnTabAudit")?.classList.add("active");
    renderLogs();
  } else if (tabName === "resep") {
    document.getElementById("btnTabResep")?.classList.add("active");
    renderRecipes();
    renderStaffManageList();
  }
}

function requestProtectedAccess(targetTab) {
  if (isUnlocked) {
    switchTab(targetTab);
    return;
  }
  const inputPass = prompt("Masukkan password Cost Control:");
  if (inputPass === null) return;
  if (inputPass === state.adminPass) {
    isUnlocked = true;
    showToast("Akses Cost Control dibuka.");
    switchTab(targetTab);
  } else {
    showToast("Password Cost Control salah.");
  }
}

function lockCostControl() {
  isUnlocked = false;
  switchTab("timbangan");
  showToast("Akses Cost Control dikunci.");
}

function setMode(mode) {
  currentMode = mode === "MASUK" ? "MASUK" : "KELUAR";
  document.getElementById("btnModeKeluar")?.classList.toggle("active-keluar", currentMode === "KELUAR");
  document.getElementById("btnModeMasuk")?.classList.toggle("active-keluar", currentMode === "MASUK");
  document.getElementById("sectionKeluar")?.classList.toggle("hidden", currentMode !== "KELUAR");
  document.getElementById("sectionMasuk")?.classList.toggle("hidden", currentMode !== "MASUK");
}

function syncPorsiButtons() {
  const btns = document.querySelectorAll(".porsi-row .porsi-quick");
  btns.forEach(btn => {
    const val = btn.textContent.includes("2") ? 2 : 1;
    btn.classList.toggle("selected", val === currentPorsi);
  });
}

function setPorsi(val, btnEl) {
  currentPorsi = Number(val) === 2 ? 2 : 1;
  document.querySelectorAll(".porsi-row .porsi-quick").forEach(b => b.classList.remove("selected"));
  if (btnEl) {
    btnEl.classList.add("selected");
  } else {
    syncPorsiButtons();
  }
}

function renderChips(containerId, items, selectedValue, onSelect) {
  const box = document.getElementById(containerId);
  if (!box) return;
  if (!items.length) {
    box.innerHTML = `<span style="font-size:0.85rem; color:#777;">Belum ada data. Tambahkan di tab Atur Standar Resep.</span>`;
    return;
  }
  box.innerHTML = items.map(item => {
    const active = item === selectedValue ? "selected" : "";
    return `<button type="button" class="chip-btn ${active}" data-val="${escapeHtml(item)}">${escapeHtml(item)}</button>`;
  }).join("");

  box.querySelectorAll(".chip-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      onSelect(btn.getAttribute("data-val"));
      renderAllChips();
    });
  });
}

function renderAllChips() {
  const menus = [...new Set(state.recipes.map(r => r.menu))];
  const bahans = [...new Set([
    ...state.recipes.map(r => r.bahan),
    ...state.logs.map(l => l.bahan)
  ].filter(Boolean))];

  renderChips("menuChips", menus, selectedMenu, val => {
    selectedMenu = val;
  });

  renderChips("bahanKeluarChips", bahans, selectedBahanKeluar, val => {
    selectedBahanKeluar = val;
  });

  renderChips("pengambilChips", state.staff, selectedPengambil, val => {
    selectedPengambil = val;
  });

  renderChips("bahanMasukChips", bahans, selectedBahanMasuk, val => {
    selectedBahanMasuk = val;
  });

  renderChips("pemasukanChips", state.staff, selectedPemasukan, val => {
    selectedPemasukan = val;
  });
}

function getStandarGram(menu, bahan, porsi) {
  const found = state.recipes.find(r => r.menu === menu && r.bahan === bahan) ||
                state.recipes.find(r => r.bahan === bahan);
  if (!found) return 0;
  return Math.round(Number(found.stdGram) * (Number(porsi) === 2 ? 2 : 1));
}

function renderRealtimeStock() {
  const box = document.getElementById("realtimeStockList");
  if (!box) return;

  const stokMap = {};
  state.recipes.forEach(r => {
    if (r.bahan && stokMap[r.bahan] === undefined) stokMap[r.bahan] = 0;
  });

  state.logs.forEach(l => {
    if (!l.bahan) return;
    if (stokMap[l.bahan] === undefined) stokMap[l.bahan] = 0;
    const berat = Number(l.aktual || 0);
    if (l.jenis === "MASUK") {
      stokMap[l.bahan] += berat;
    } else if (l.jenis === "KELUAR") {
      stokMap[l.bahan] -= berat;
    }
  });

  const entries = Object.entries(stokMap);
  if (!entries.length) {
    box.innerHTML = `<span style="font-size:0.85rem; color:#777;">Belum ada bahan tercatat.</span>`;
    return;
  }

  box.innerHTML = entries.map(([bahan, gram]) => `
    <div class="stok-item">
      <strong>${escapeHtml(bahan)}</strong>
      <span>${Number(gram).toLocaleString("id-ID")} g</span>
    </div>
  `).join("");
}

async function simpanTimbangan() {
  const now = new Date();
  let item = null;

  if (currentMode === "KELUAR") {
    const porsi = currentPorsi;
    const aktual = Number(document.getElementById("inputBeratKeluar")?.value || 0);
    if (!selectedBahanKeluar || !selectedPengambil || aktual <= 0) {
      showToast("Pilih bahan keluar, isi angka timbangan (> 0), dan pilih orang.");
      return;
    }
    const menuNama = selectedMenu || "Umum";
    const standar = getStandarGram(menuNama, selectedBahanKeluar, porsi);
    item = {
      id: Date.now(),
      umkm: state.umkmName || "-",
      tanggal: formatTanggal(now),
      jam: formatJam(now),
      jenis: "KELUAR",
      menu: menuNama,
      porsi,
      bahan: selectedBahanKeluar,
      standar,
      aktual,
      orang: selectedPengambil
    };
  } else {
    const aktual = Number(document.getElementById("inputBeratMasuk")?.value || 0);
    if (!selectedBahanMasuk || !selectedPemasukan || aktual <= 0) {
      showToast("Pilih bahan masuk, isi angka timbangan (> 0), dan pilih orang.");
      return;
    }
    item = {
      id: Date.now(),
      umkm: state.umkmName || "-",
      tanggal: formatTanggal(now),
      jam: formatJam(now),
      jenis: "MASUK",
      menu: "Stok Masuk",
      porsi: 1,
      bahan: selectedBahanMasuk,
      standar: aktual,
      aktual,
      orang: selectedPemasukan
    };
  }

  state.logs.unshift(item);
  saveState();
  updateTodaySummary();
  renderRealtimeStock();
  if (isUnlocked) renderLogs();

  if (currentMode === "KELUAR") {
    const el = document.getElementById("inputBeratKeluar");
    if (el) el.value = "";
  } else {
    const el = document.getElementById("inputBeratMasuk");
    if (el) el.value = "";
  }

  if (sb) {
    const { error } = await sb.from("logs").insert([item]);
    if (error) {
      console.error("Error insert logs:", error.message);
      showToast(`Gagal kirim ke Supabase: ${error.message}`);
      return;
    }
  }

  showToast("Catatan timbangan tersimpan ke Supabase.");
}

function updateTodaySummary() {
  const today = formatTanggal();
  const todayLogs = state.logs.filter(l => l.tanggal === today);
  const el = document.getElementById("todayCountSummary");
  if (el) {
    el.textContent = `Total input tercatat hari ini: ${todayLogs.length} transaksi.`;
  }
}

function setViewFilter(mode) {
  currentViewFilter = mode === "SEMUA" ? "SEMUA" : "SELISIH";
  document.getElementById("pillSelisih")?.classList.toggle("active", currentViewFilter === "SELISIH");
  document.getElementById("pillSemua")?.classList.toggle("active", currentViewFilter === "SEMUA");
  renderLogs();
}

function renderLogs() {
  const tbody = document.getElementById("logTableBody");
  const banner = document.getElementById("auditBanner");
  if (!tbody) return;

  const selectedDate = document.getElementById("filterTanggal")?.value || formatTanggal();
  const dateLogs = state.logs.filter(l => l.tanggal === selectedDate);

  const rowsData = dateLogs.filter(item => {
    const selisih = Number(item.aktual) - Number(item.standar);
    if (currentViewFilter === "SELISIH") {
      return item.jenis === "KELUAR" && selisih !== 0;
    }
    return true;
  });

  if (banner) {
    const diffCount = dateLogs.filter(l => l.jenis === "KELUAR" && Number(l.aktual) - Number(l.standar) !== 0).length;
    if (diffCount > 0) {
      banner.className = "audit-banner banner-warn";
      banner.textContent = `Terdapat ${diffCount} catatan selisih pada tanggal ${selectedDate}.`;
    } else {
      banner.className = "audit-banner banner-clean";
      banner.textContent = `Tidak ada selisih pada tanggal ${selectedDate}.`;
    }
  }

  if (!rowsData.length) {
    tbody.innerHTML = `<tr><td colspan="7">Belum ada catatan untuk filter yang dipilih.</td></tr>`;
    return;
  }

  tbody.innerHTML = rowsData.map(item => {
    const selisih = Number(item.aktual) - Number(item.standar);
    const sign = selisih > 0 ? "+" : "";
    return `
      <tr>
        <td>${escapeHtml(item.jam)} — ${escapeHtml(item.orang)}</td>
        <td>${escapeHtml(item.jenis)} / ${escapeHtml(item.menu)} (${escapeHtml(item.porsi)} katel)</td>
        <td>${escapeHtml(item.bahan)}</td>
        <td>${escapeHtml(item.standar)} g</td>
        <td>${escapeHtml(item.aktual)} g</td>
        <td>${sign}${escapeHtml(selisih)} g</td>
        <td><button type="button" class="btn-outline" onclick="hapusLog(${Number(item.id)})">Hapus</button></td>
      </tr>
    `;
  }).join("");
}

async function hapusLog(id) {
  state.logs = state.logs.filter(item => Number(item.id) !== Number(id));
  saveState();
  updateTodaySummary();
  renderRealtimeStock();
  renderLogs();
  showToast("Catatan dihapus.");

  if (sb) {
    const { error } = await sb.from("logs").delete().eq("id", Number(id));
    if (error) console.error("Error delete log:", error.message);
  }
}

function exportCSV() {
  const headers = ["Tanggal", "Jam", "Usaha", "Jenis", "Menu", "Porsi", "Bahan", "Standar_g", "Aktual_g", "Selisih_g", "Orang"];
  const lines = [headers.join(",")];
  state.logs.forEach(l => {
    const selisih = Number(l.aktual) - Number(l.standar);
    const row = [
      l.tanggal, l.jam, l.umkm, l.jenis, l.menu, l.porsi, l.bahan, l.standar, l.aktual, selisih, l.orang
    ].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`);
    lines.push(row.join(","));
  });

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cost-controll-${formatTanggal()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function handleRecipeSubmit(event) {
  event.preventDefault();
  const menu = (document.getElementById("newMenuName")?.value || "").trim();
  const bahan = (document.getElementById("newIngredientName")?.value || "").trim();
  const stdGram = Number(document.getElementById("newStdGram")?.value || 0);

  if (!menu || !bahan || stdGram <= 0) {
    showToast("Lengkapi nama menu, bahan, dan standar gram.");
    return;
  }

  const newRecipe = { id: Date.now(), menu, bahan, stdGram };
  state.recipes.push(newRecipe);
  saveState();
  renderAllChips();
  renderRealtimeStock();
  renderRecipes();

  document.getElementById("newMenuName").value = "";
  document.getElementById("newIngredientName").value = "";
  document.getElementById("newStdGram").value = "";

  if (sb) {
    const { error } = await sb.from("recipes").upsert([{
      id: newRecipe.id,
      menu: newRecipe.menu,
      bahan: newRecipe.bahan,
      std_gram: newRecipe.stdGram
    }], { onConflict: "id" });
    if (error) {
      console.error("Error upsert recipe:", error.message);
      showToast(`Gagal simpan resep ke Supabase: ${error.message}`);
      return;
    }
  }

  showToast("Standar resep disimpan ke Supabase.");
}

async function editResep(id) {
  const target = state.recipes.find(r => Number(r.id) === Number(id));
  if (!target) return;

  const menuBaru = prompt("Edit Nama Menu:", target.menu);
  if (menuBaru === null) return;
  const bahanBaru = prompt("Edit Nama Bahan:", target.bahan);
  if (bahanBaru === null) return;
  const gramBaruInput = prompt("Edit Standar Berat / 1 Katel (Gram):", String(target.stdGram));
  if (gramBaruInput === null) return;

  const menuClean = menuBaru.trim();
  const bahanClean = bahanBaru.trim();
  const gramClean = Number(gramBaruInput);

  if (!menuClean || !bahanClean || gramClean <= 0) {
    showToast("Data edit tidak valid. Nama menu, bahan, dan gram (> 0) wajib diisi.");
    return;
  }

  if (selectedMenu === target.menu) selectedMenu = menuClean;
  if (selectedBahanKeluar === target.bahan) selectedBahanKeluar = bahanClean;
  if (selectedBahanMasuk === target.bahan) selectedBahanMasuk = bahanClean;

  target.menu = menuClean;
  target.bahan = bahanClean;
  target.stdGram = gramClean;

  saveState();
  renderAllChips();
  renderRealtimeStock();
  renderRecipes();

  if (sb) {
    const { error } = await sb.from("recipes").upsert([{
      id: Number(target.id),
      menu: target.menu,
      bahan: target.bahan,
      std_gram: target.stdGram
    }], { onConflict: "id" });
    if (error) {
      console.error("Error update recipe:", error.message);
      showToast(`Gagal update resep di Supabase: ${error.message}`);
      return;
    }
  }

  showToast("Standar resep diperbarui.");
}

async function hapusResep(id) {
  state.recipes = state.recipes.filter(r => Number(r.id) !== Number(id));
  saveState();
  renderAllChips();
  renderRealtimeStock();
  renderRecipes();
  showToast("Resep dihapus.");

  if (sb) {
    const { error } = await sb.from("recipes").delete().eq("id", Number(id));
    if (error) console.error("Error delete recipe:", error.message);
  }
}

function renderRecipes() {
  const tbody = document.getElementById("recipeTableBody");
  if (!tbody) return;

  if (!state.recipes.length) {
    tbody.innerHTML = `<tr><td colspan="4">Belum ada standar resep.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.recipes.map(r => `
    <tr>
      <td>${escapeHtml(r.menu)}</td>
      <td>${escapeHtml(r.bahan)}</td>
      <td>${escapeHtml(r.stdGram)} g</td>
      <td style="display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" class="btn-outline" onclick="editResep(${Number(r.id)})">Edit</button>
        <button type="button" class="btn-outline" onclick="hapusResep(${Number(r.id)})">Hapus</button>
      </td>
    </tr>
  `).join("");
}

async function addStaff() {
  const inputEl = document.getElementById("newStaffName");
  const nama = (inputEl?.value || "").trim();
  if (!nama) return;

  if (!state.staff.includes(nama)) {
    state.staff.push(nama);
    saveState();
    renderAllChips();
    renderStaffManageList();

    if (sb) {
      const { error } = await sb.from("staff").upsert([{ nama }], { onConflict: "nama" });
      if (error) {
        console.error("Error upsert staff:", error.message);
        showToast(`Gagal simpan nama ke Supabase: ${error.message}`);
        if (inputEl) inputEl.value = "";
        return;
      }
    }

    showToast("Nama orang ditambahkan.");
  }
  if (inputEl) inputEl.value = "";
}

async function hapusStaff(nama) {
  state.staff = state.staff.filter(n => n !== nama);
  if (selectedPengambil === nama) selectedPengambil = "";
  if (selectedPemasukan === nama) selectedPemasukan = "";
  saveState();
  renderAllChips();
  renderStaffManageList();
  showToast("Nama orang dihapus.");

  if (sb) {
    const { error } = await sb.from("staff").delete().eq("nama", nama);
    if (error) {
      console.error("Error delete staff:", error.message);
      showToast(`Gagal hapus di Supabase: ${error.message}`);
    }
  }
}

function renderStaffManageList() {
  const box = document.getElementById("staffManageList");
  if (!box) return;
  if (!state.staff.length) {
    box.innerHTML = `<span style="font-size:0.85rem; color:#777;">Belum ada nama orang tersimpan.</span>`;
    return;
  }
  box.innerHTML = state.staff.map(nama => `
    <span class="chip-btn">${escapeHtml(nama)} <strong style="cursor:pointer; margin-left:6px;" onclick="hapusStaff('${escapeHtml(nama).replace(/'/g, "\\'")}')">×</strong></span>
  `).join("");
}

function updateAdminPassword() {
  const passEl = document.getElementById("newAdminPassInput");
  const newPass = (passEl?.value || "").trim();
  if (!newPass) {
    showToast("Masukkan password baru.");
    return;
  }
  state.adminPass = newPass;
  saveState();
  if (passEl) passEl.value = "";
  showToast("Password Cost Control diperbarui.");
}

async function loadFromSupabase() {
  if (!sb) return;
  try {
    const { data: recData, error: recErr } = await sb.from("recipes").select("*").order("id", { ascending: true });
    if (recErr) console.warn("Error select recipes:", recErr.message);
    if (Array.isArray(recData)) {
      state.recipes = recData.map(r => ({
        id: Number(r.id),
        menu: r.menu,
        bahan: r.bahan,
        stdGram: Number(r.std_gram)
      }));
    }

    const { data: stfData, error: stfErr } = await sb.from("staff").select("*").order("id", { ascending: true });
    if (stfErr) console.warn("Error select staff:", stfErr.message);
    if (Array.isArray(stfData)) {
      state.staff = stfData.map(s => s.nama);
    }

    const { data: logData, error: logErr } = await sb.from("logs").select("*").order("id", { ascending: false });
    if (logErr) console.warn("Error select logs:", logErr.message);
    if (Array.isArray(logData)) {
      state.logs = logData.map(l => ({
        id: Number(l.id),
        umkm: l.umkm || state.umkmName || "-",
        tanggal: l.tanggal,
        jam: l.jam,
        jenis: l.jenis,
        menu: l.menu,
        porsi: Number(l.porsi || 1),
        bahan: l.bahan,
        standar: Number(l.standar || 0),
        aktual: Number(l.aktual || 0),
        orang: l.orang
      }));
    }

    saveState();
    renderAllChips();
    updateTodaySummary();
    renderRealtimeStock();
    if (isUnlocked) {
      renderLogs();
      renderRecipes();
      renderStaffManageList();
    }
  } catch (err) {
    console.warn("Gagal sinkronisasi Supabase:", err);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  bindThemePicker();
  applyTheme(state.tema);

  document.getElementById("authForm")?.addEventListener("submit", handleAuthSubmit);
  document.getElementById("recipeForm")?.addEventListener("submit", handleRecipeSubmit);

  if (state.loggedInUser && state.umkmName) {
    const userInput = document.getElementById("authUser");
    const umkmInput = document.getElementById("umkmNameInput");
    if (userInput) userInput.value = state.loggedInUser;
    if (umkmInput) umkmInput.value = state.umkmName;
    showAppScreen();
    loadFromSupabase();
  }
});
