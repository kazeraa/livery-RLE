/* =========================================================
   RLE store
   A small localStorage-backed data layer for the demo.
   Note: this is client-side only. Passwords can be read by
   anyone with access to the browser storage. Production needs
   a server, hashed credentials, and Discord OAuth.
   ========================================================= */

(function () {
  "use strict";

  var STATE_KEY = "rle:state:v1";
  var SESSION_KEY = "rle:session:v1";
  var VERSION = 1;
  var state = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function uid(prefix) {
    var raw = "";
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      raw = window.crypto.randomUUID().replace(/-/g, "").slice(0, 10);
    } else {
      raw = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    }
    return (prefix || "id") + "-" + raw;
  }

  function makeInitialState() {
    return {
      version: VERSION,
      branding: clone(window.RLEData.DEFAULT_BRANDING),
      trucks: clone(window.RLEData.TRUCKS),
      creators: clone(window.RLEData.CREATORS),
      liveries: clone(window.RLEData.LIVERIES),
      activity: clone(window.RLEData.ACTIVITY),
    };
  }

  function normalise(raw) {
    if (!raw || typeof raw !== "object") return makeInitialState();
    var base = makeInitialState();
    var seedTrucks = {};
    base.trucks.forEach(function (truck) {
      seedTrucks[truck.id] = truck;
    });
    var trucks = (Array.isArray(raw.trucks) && raw.trucks.length ? raw.trucks : base.trucks).map(function (truck) {
      return Object.assign({}, seedTrucks[truck.id] || {}, truck);
    });
    return {
      version: VERSION,
      branding: Object.assign(base.branding, raw.branding && typeof raw.branding === "object" ? raw.branding : {}),
      trucks: trucks,
      creators: Array.isArray(raw.creators) ? raw.creators : base.creators,
      liveries: (Array.isArray(raw.liveries) ? raw.liveries : base.liveries).map(function (livery) {
        return Object.assign({ patternImage: "", previewImage: "" }, livery);
      }),
      activity: Array.isArray(raw.activity) ? raw.activity : base.activity,
    };
  }

  function load() {
    if (state) return state;
    try {
      var raw = window.localStorage.getItem(STATE_KEY);
      state = raw ? normalise(JSON.parse(raw)) : makeInitialState();
    } catch (error) {
      state = makeInitialState();
    }
    persist();
    return state;
  }

  function persist() {
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch (error) {
      if (window.RLEUI && window.RLEUI.toast) {
        window.RLEUI.toast({
          title: "Penyimpanan penuh",
          message: "Data tidak bisa disimpan. Hapus livery lama, perkecil gambar, atau reset data demo.",
          type: "error",
        });
      }
    }
  }

  function save() {
    persist();
    document.dispatchEvent(new CustomEvent("rle:change", { detail: clone(state) }));
    return state;
  }

  function addActivity(text, type) {
    state.activity.unshift({
      id: uid("a"),
      text: text,
      type: type || "system",
      at: new Date().toISOString(),
    });
    state.activity = state.activity.slice(0, 40);
  }

  /* ---------------- queries ---------------- */

  function getTruck(id) {
    return state.trucks.find(function (truck) {
      return truck.id === id;
    }) || null;
  }

  function getCreator(id) {
    return state.creators.find(function (creator) {
      return creator.id === id;
    }) || null;
  }

  function getLivery(id) {
    return state.liveries.find(function (livery) {
      return livery.id === id;
    }) || null;
  }

  function creatorLiveryCount(creatorId) {
    return state.liveries.filter(function (livery) {
      return livery.creatorId === creatorId;
    }).length;
  }

  function truckLiveryCount(truckId) {
    return state.liveries.filter(function (livery) {
      return livery.truckId === truckId;
    }).length;
  }

  function sortedLiveries() {
    return state.liveries.slice().sort(function (a, b) {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }

  function stats() {
    var activePasswords = state.liveries.filter(function (livery) {
      return Boolean(livery.password);
    }).length;
    return {
      liveries: state.liveries.length,
      trucks: state.trucks.length,
      creators: state.creators.length,
      passwords: activePasswords,
      missingPasswords: state.liveries.length - activePasswords,
    };
  }

  /* ---------------- session ---------------- */

  function getSession() {
    try {
      var raw = window.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var session = JSON.parse(raw);
      if (!session || (session.role !== "admin" && session.role !== "member")) return null;
      return session;
    } catch (error) {
      return null;
    }
  }

  function setSession(session) {
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (error) {
      /* session is a nicety; the app still works for this page load */
    }
    document.dispatchEvent(new CustomEvent("rle:session", { detail: session }));
    return session;
  }

  function loginAdmin(username, password) {
    var user = String(username || "").trim().toLowerCase();
    var expectedUser = String(state.branding.adminUser || "").trim().toLowerCase();
    if (user !== expectedUser || String(password || "") !== String(state.branding.adminPass || "")) {
      return { ok: false, message: "Username atau password admin tidak cocok." };
    }
    return {
      ok: true,
      session: setSession({ role: "admin", name: "Admin RLE", at: new Date().toISOString() }),
    };
  }

  function loginMember(name, confirmed) {
    var handle = String(name || "").trim().replace(/^@/, "");
    if (handle.length < 2) {
      return { ok: false, message: "Isi nama Discord kamu, minimal 2 karakter." };
    }
    if (!confirmed) {
      return { ok: false, message: "Centang konfirmasi bahwa kamu sudah bergabung di Discord RLE." };
    }
    return {
      ok: true,
      session: setSession({
        role: "member",
        name: handle,
        at: new Date().toISOString(),
      }),
    };
  }

  function logout() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* ignore */
    }
    document.dispatchEvent(new CustomEvent("rle:session", { detail: null }));
  }

  function isAdmin(session) {
    return Boolean(session && session.role === "admin");
  }

  function canViewPasswords(session) {
    return Boolean(session && (session.role === "admin" || session.role === "member"));
  }

  /* ---------------- livery actions ---------------- */

  function addLivery(input) {
    var name = String(input.name || "").trim();
    if (!name) return { ok: false, message: "Nama livery wajib diisi." };
    if (!getTruck(input.truckId)) return { ok: false, message: "Pilih truk yang valid." };
    if (!getCreator(input.creatorId)) return { ok: false, message: "Pilih kreator yang valid." };

    var livery = {
      id: uid("l"),
      name: name,
      truckId: input.truckId,
      creatorId: input.creatorId,
      patternImage: String(input.patternImage || ""),
      previewImage: String(input.previewImage || ""),
      password: String(input.password || "").trim(),
      note: String(input.note || "").trim(),
      createdAt: new Date().toISOString(),
    };
    state.liveries.push(livery);
    addActivity("Livery " + livery.name + " ditambahkan", "livery");
    save();
    return { ok: true, livery: livery };
  }

  function updateLivery(id, patch) {
    var livery = getLivery(id);
    if (!livery) return { ok: false, message: "Livery tidak ditemukan." };
    if (patch.name != null) {
      var name = String(patch.name).trim();
      if (!name) return { ok: false, message: "Nama livery wajib diisi." };
      livery.name = name;
    }
    if (patch.truckId != null) {
      if (!getTruck(patch.truckId)) return { ok: false, message: "Truk tidak ditemukan." };
      livery.truckId = patch.truckId;
    }
    if (patch.creatorId != null) {
      if (!getCreator(patch.creatorId)) return { ok: false, message: "Kreator tidak ditemukan." };
      livery.creatorId = patch.creatorId;
    }
    ["patternImage", "previewImage", "note"].forEach(function (key) {
      if (patch[key] != null) livery[key] = String(patch[key]);
    });
    addActivity("Livery " + livery.name + " diperbarui", "livery");
    save();
    return { ok: true, livery: livery };
  }

  function deleteLivery(id) {
    var livery = getLivery(id);
    if (!livery) return { ok: false, message: "Livery tidak ditemukan." };
    state.liveries = state.liveries.filter(function (item) {
      return item.id !== id;
    });
    addActivity("Livery " + livery.name + " dihapus", "livery");
    save();
    return { ok: true };
  }

  function setLiveryPassword(id, password) {
    var livery = getLivery(id);
    if (!livery) return { ok: false, message: "Livery tidak ditemukan." };
    var next = String(password || "").trim();
    var had = Boolean(livery.password);
    livery.password = next;
    var message;
    if (next && had) message = "Password " + livery.name + " diperbarui";
    else if (next) message = "Password " + livery.name + " ditambahkan";
    else message = "Password " + livery.name + " dihapus";
    addActivity(message, "password");
    save();
    return { ok: true, livery: livery };
  }

  /* ---------------- creator actions ---------------- */

  function addCreator(input) {
    var name = String(input.name || "").trim();
    var handle = String(input.handle || "").trim().replace(/^@/, "");
    if (!name) return { ok: false, message: "Nama kreator wajib diisi." };
    if (!handle) return { ok: false, message: "Username kreator wajib diisi." };
    var duplicate = state.creators.some(function (creator) {
      return creator.handle.toLowerCase() === handle.toLowerCase();
    });
    if (duplicate) return { ok: false, message: "Username itu sudah dipakai kreator lain." };
    var creator = {
      id: uid("c"),
      name: name,
      handle: handle,
      role: String(input.role || "Livery artist").trim() || "Livery artist",
      note: String(input.note || "").trim(),
    };
    state.creators.push(creator);
    addActivity("Kreator " + creator.name + " bergabung", "creator");
    save();
    return { ok: true, creator: creator };
  }

  function updateCreator(id, input) {
    var creator = getCreator(id);
    if (!creator) return { ok: false, message: "Kreator tidak ditemukan." };
    var name = String(input.name != null ? input.name : creator.name).trim();
    var handle = String(input.handle != null ? input.handle : creator.handle).trim().replace(/^@/, "");
    if (!name) return { ok: false, message: "Nama kreator wajib diisi." };
    if (!handle) return { ok: false, message: "Username kreator wajib diisi." };
    var duplicate = state.creators.some(function (other) {
      return other.id !== id && other.handle.toLowerCase() === handle.toLowerCase();
    });
    if (duplicate) return { ok: false, message: "Username itu sudah dipakai kreator lain." };
    creator.name = name;
    creator.handle = handle;
    creator.role = String(input.role != null ? input.role : creator.role).trim() || "Livery artist";
    creator.note = String(input.note != null ? input.note : creator.note).trim();
    addActivity("Data kreator " + creator.name + " diperbarui", "creator");
    save();
    return { ok: true, creator: creator };
  }

  function deleteCreator(id) {
    var creator = getCreator(id);
    if (!creator) return { ok: false, message: "Kreator tidak ditemukan." };
    var count = creatorLiveryCount(id);
    if (count > 0) {
      return {
        ok: false,
        message: creator.name + " masih memegang " + count + " livery. Pindahkan livery ke kreator lain sebelum menghapus.",
      };
    }
    state.creators = state.creators.filter(function (item) {
      return item.id !== id;
    });
    addActivity("Kreator " + creator.name + " dihapus", "creator");
    save();
    return { ok: true };
  }

  /* ---------------- branding / admin ---------------- */

  function updateBranding(patch) {
    Object.assign(state.branding, patch);
    addActivity("Identitas situs diperbarui", "branding");
    save();
    return { ok: true };
  }

  function changeAdminPassword(current, next) {
    if (String(current || "") !== String(state.branding.adminPass || "")) {
      return { ok: false, message: "Password admin saat ini tidak cocok." };
    }
    if (String(next || "").length < 6) {
      return { ok: false, message: "Password baru minimal 6 karakter." };
    }
    state.branding.adminPass = String(next);
    addActivity("Password admin diperbarui", "branding");
    save();
    return { ok: true };
  }

  function resetDemo() {
    state = makeInitialState();
    save();
    return state;
  }

  /* ---------------- formatting helpers ---------------- */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    return String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join("");
  }

  function maskPassword() {
    return "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
  }

  function formatDate(value) {
    try {
      return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
    } catch (error) {
      return "";
    }
  }

  function timeAgo(value) {
    var then = new Date(value).getTime();
    if (!then) return "";
    var diff = Math.max(0, Date.now() - then);
    var minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "baru saja";
    if (minutes < 60) return minutes + " menit lalu";
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + " jam lalu";
    var days = Math.floor(hours / 24);
    if (days < 7) return days + " hari lalu";
    var weeks = Math.floor(days / 7);
    if (weeks < 5) return weeks + " minggu lalu";
    return formatDate(value);
  }

  function copyText(value) {
    var text = String(value);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (error) {
        reject(error);
      }
    });
  }

  load();

  window.RLEStore = {
    get state() {
      return state;
    },
    stats: stats,
    getTruck: getTruck,
    getCreator: getCreator,
    getLivery: getLivery,
    creatorLiveryCount: creatorLiveryCount,
    truckLiveryCount: truckLiveryCount,
    sortedLiveries: sortedLiveries,
    getSession: getSession,
    loginAdmin: loginAdmin,
    loginMember: loginMember,
    logout: logout,
    isAdmin: isAdmin,
    canViewPasswords: canViewPasswords,
    addLivery: addLivery,
    updateLivery: updateLivery,
    deleteLivery: deleteLivery,
    setLiveryPassword: setLiveryPassword,
    addCreator: addCreator,
    updateCreator: updateCreator,
    deleteCreator: deleteCreator,
    updateBranding: updateBranding,
    changeAdminPassword: changeAdminPassword,
    resetDemo: resetDemo,
    addActivity: addActivity,
    save: save,
    uid: uid,
    esc: esc,
    initials: initials,
    maskPassword: maskPassword,
    formatDate: formatDate,
    timeAgo: timeAgo,
    copyText: copyText,
  };
})();
