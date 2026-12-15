/* =========================================================
   RLE store
   Shared data layer. Logo, liveries, crew, passwords, and
   branding live in Supabase so every visitor sees the same
   content. Uploads go to Supabase Storage; only the random
   login session token is kept in localStorage.
   ========================================================= */

(function () {
  "use strict";

  var SUPABASE_URL = "https://ammwiparzahttzyswlcu.supabase.co";
  var SUPABASE_KEY = "sb_publishable_4qErYzleS_8FvPhfbhzRsg_Lau003DB";
  var STORAGE_BUCKET = "rle-site";
  var SESSION_KEY = "rle:session:v1";
  var VERSION = 1;
  var SYNC_INTERVAL = 45000;

  var MIME_EXT = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "image/gif": "gif",
    "image/avif": "avif",
  };

  var writeSeq = 0;
  var inFlightRefresh = null;
  var syncError = "";
  var readyResolve;
  var ready = new Promise(function (resolve) {
    readyResolve = resolve;
  });
  var syncStarted = false;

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
      branding: Object.assign({}, base.branding, raw.branding && typeof raw.branding === "object" ? raw.branding : {}),
      trucks: trucks,
      creators: Array.isArray(raw.creators) ? raw.creators : base.creators,
      liveries: (Array.isArray(raw.liveries) ? raw.liveries : base.liveries).map(function (livery) {
        var item = Object.assign(
          { patternImage: "", previewImage: "", password: "", note: "", pattern: "", colorA: "", colorB: "", accent: "" },
          livery
        );
        item.patternImage = String(item.patternImage || "");
        item.previewImage = String(item.previewImage || "");
        item.password = String(item.password || "");
        item.hasPassword = Boolean(item.hasPassword || item.password);
        return item;
      }),
      activity: Array.isArray(raw.activity) ? raw.activity : base.activity,
    };
  }

  var state = normalise(makeInitialState());

  /* ---------------- transport ---------------- */

  function rpc(fn, args) {
    return window
      .fetch(SUPABASE_URL + "/rest/v1/rpc/" + fn, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: "Bearer " + SUPABASE_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(args || {}),
      })
      .then(function (response) {
        return response.text().then(function (text) {
          var data = null;
          try {
            data = text ? JSON.parse(text) : null;
          } catch (error) {
            data = null;
          }
          if (!response.ok) {
            var detail =
              (data && (data.message || data.error_description || data.error || data.msg)) ||
              "Server menolak permintaan (" + response.status + ").";
            var error = new Error(detail);
            error.status = response.status;
            throw error;
          }
          return data;
        });
      });
  }

  function transportMessage(error) {
    if (error && error.status) return error.message || "Server menolak permintaan.";
    return "Tidak bisa terhubung ke server. Periksa koneksi internet lalu coba lagi.";
  }

  function uploadErrorMessage(error) {
    if (error && error.status) return "Gambar gagal diunggah: " + (error.message || "server menolak file.");
    return "Gambar gagal diunggah. Periksa koneksi internet lalu coba lagi.";
  }

  /* ---------------- state sync ---------------- */

  function applyPayload(payload, forceNotify) {
    var next = normalise(payload);
    var changed = JSON.stringify(next) !== JSON.stringify(state);
    state = next;
    if (changed || forceNotify) {
      document.dispatchEvent(new CustomEvent("rle:change", { detail: clone(state) }));
    }
    return changed;
  }

  function refresh() {
    if (inFlightRefresh) return inFlightRefresh;
    var seqAtStart = writeSeq;
    var sentToken = currentToken();
    inFlightRefresh = rpc("rle_site_state", { p_token: sentToken }).then(
      function (payload) {
        if (seqAtStart === writeSeq) {
          if (sentToken && payload && payload.authenticated === false) {
            expireSession();
          }
          applyPayload(payload, false);
          syncError = "";
        }
        return state;
      },
      function (error) {
        syncError = transportMessage(error);
        throw error;
      }
    );
    inFlightRefresh.then(
      function () {
        inFlightRefresh = null;
      },
      function () {
        inFlightRefresh = null;
      }
    );
    return inFlightRefresh;
  }

  function startSync() {
    if (syncStarted) return;
    syncStarted = true;
    window.setInterval(function () {
      if (document.visibilityState === "hidden") return;
      refresh().catch(function () {});
    }, SYNC_INTERVAL);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") refresh().catch(function () {});
    });
    window.addEventListener("focus", function () {
      refresh().catch(function () {});
    });
    window.addEventListener("online", function () {
      refresh().catch(function () {});
    });
  }

  /* ---------------- queries ---------------- */

  function getTruck(id) {
    return (
      state.trucks.find(function (truck) {
        return truck.id === id;
      }) || null
    );
  }

  function getCreator(id) {
    return (
      state.creators.find(function (creator) {
        return creator.id === id;
      }) || null
    );
  }

  function getLivery(id) {
    return (
      state.liveries.find(function (livery) {
        return livery.id === id;
      }) || null
    );
  }

  function hasPassword(livery) {
    return Boolean(livery && (livery.password || livery.hasPassword));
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
    var activePasswords = state.liveries.filter(hasPassword).length;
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
      if (!session || (session.role !== "admin" && session.role !== "member") || !session.token) return null;
      return session;
    } catch (error) {
      return null;
    }
  }

  function writeSession(session) {
    try {
      if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else window.localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      /* session is a nicety; the app still works for this page load */
    }
  }

  function currentToken() {
    var session = getSession();
    return session && session.token ? session.token : null;
  }

  function stripSecrets() {
    state.branding.adminUser = "";
    state.branding.adminPass = "";
    (state.liveries || []).forEach(function (livery) {
      livery.hasPassword = Boolean(livery.hasPassword || livery.password);
      livery.password = "";
    });
    state = normalise(state);
  }

  function expireSession() {
    writeSession(null);
    stripSecrets();
    document.dispatchEvent(new CustomEvent("rle:change", { detail: clone(state) }));
    document.dispatchEvent(new CustomEvent("rle:session", { detail: null }));
  }

  function finishLogin(res) {
    if (!res || !res.ok) return { ok: false, message: (res && res.message) || "Login gagal." };
    var previousToken = currentToken();
    var session = Object.assign({}, res.session, { token: res.token });
    writeSession(session);
    writeSeq += 1;
    if (res.state) applyPayload(res.state, true);
    if (previousToken && previousToken !== session.token) {
      rpc("rle_site_logout", { p_token: previousToken }).catch(function () {});
    }
    document.dispatchEvent(new CustomEvent("rle:session", { detail: session }));
    return { ok: true, session: session };
  }

  function loginAdmin(username, password) {
    return rpc("rle_site_admin_login", {
      p_user: String(username || ""),
      p_pass: String(password || ""),
    }).then(finishLogin, function (error) {
      return { ok: false, message: transportMessage(error) };
    });
  }

  function loginMember(name, confirmed) {
    var handle = String(name || "")
      .trim()
      .replace(/^@/, "");
    if (handle.length < 2) {
      return Promise.resolve({ ok: false, message: "Isi nama Discord kamu, minimal 2 karakter." });
    }
    if (!confirmed) {
      return Promise.resolve({ ok: false, message: "Centang konfirmasi bahwa kamu sudah bergabung di Discord RLE." });
    }
    return rpc("rle_site_member_login", { p_name: handle }).then(finishLogin, function (error) {
      return { ok: false, message: transportMessage(error) };
    });
  }

  function logout() {
    var session = getSession();
    writeSession(null);
    writeSeq += 1;
    stripSecrets();
    document.dispatchEvent(new CustomEvent("rle:change", { detail: clone(state) }));
    document.dispatchEvent(new CustomEvent("rle:session", { detail: null }));
    if (session && session.token) {
      rpc("rle_site_logout", { p_token: session.token }).catch(function () {});
    }
    refresh().catch(function () {});
  }

  function isAdmin(session) {
    return Boolean(session && session.role === "admin");
  }

  function canViewPasswords(session) {
    return Boolean(session && (session.role === "admin" || session.role === "member"));
  }

  /* ---------------- uploads + admin calls ---------------- */

  function dataUrlToBlob(dataUrl) {
    var match = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/i.exec(dataUrl);
    if (!match) throw new Error("Data gambar tidak valid.");
    var mime = match[1] || "image/png";
    var content = match[3] || "";
    if (match[2]) {
      var binary = window.atob(content);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return new Blob([bytes], { type: mime });
    }
    var decoded = decodeURIComponent(content);
    var textBytes = new Uint8Array(decoded.length);
    for (var j = 0; j < decoded.length; j += 1) textBytes[j] = decoded.charCodeAt(j);
    return new Blob([textBytes], { type: mime });
  }

  function uploadImage(value, folder) {
    var source = String(value || "");
    if (!source) return Promise.resolve("");
    if (!/^data:/i.test(source)) return Promise.resolve(source);
    var blob;
    try {
      blob = dataUrlToBlob(source);
    } catch (error) {
      return Promise.reject(error);
    }
    var mime = blob.type || "image/png";
    var ext = MIME_EXT[mime] || "png";
    var path = folder + "/" + uid("img") + "-" + Date.now().toString(36) + "." + ext;
    return window
      .fetch(SUPABASE_URL + "/storage/v1/object/" + STORAGE_BUCKET + "/" + path, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: "Bearer " + SUPABASE_KEY,
          "Content-Type": mime,
          "cache-control": "31536000",
          "x-upsert": "false",
        },
        body: blob,
      })
      .then(function (response) {
        if (!response.ok) {
          return response.text().then(function (text) {
            var detail = "";
            try {
              detail = JSON.parse(text).message || "";
            } catch (error) {
              detail = "";
            }
            var err = new Error(detail || "Gambar gagal diunggah (" + response.status + ").");
            err.status = response.status;
            throw err;
          });
        }
        return SUPABASE_URL + "/storage/v1/object/public/" + STORAGE_BUCKET + "/" + path;
      });
  }

  function adminCall(fn, args) {
    var session = getSession();
    if (!isAdmin(session)) {
      return Promise.resolve({ ok: false, unauthorized: true, message: "Sesi admin tidak ditemukan. Silakan masuk lagi." });
    }
    var payload = Object.assign({ p_token: session.token }, args || {});
    return rpc(fn, payload).then(
      function (res) {
        if (!res || typeof res !== "object") return { ok: false, message: "Respons server tidak dikenali." };
        if (!res.ok) {
          if (res.unauthorized) {
            expireSession();
            refresh().catch(function () {});
          }
          return res;
        }
        writeSeq += 1;
        if (res.state) applyPayload(res.state, true);
        return res;
      },
      function (error) {
        return { ok: false, message: transportMessage(error) };
      }
    );
  }

  /* ---------------- livery actions ---------------- */

  function addLivery(input) {
    var name = String(input.name || "").trim();
    if (!name) return Promise.resolve({ ok: false, message: "Nama livery wajib diisi." });
    if (!getTruck(input.truckId)) return Promise.resolve({ ok: false, message: "Pilih truk yang valid." });
    if (!getCreator(input.creatorId)) return Promise.resolve({ ok: false, message: "Pilih kreator yang valid." });
    return Promise.all([uploadImage(input.patternImage, "liveries"), uploadImage(input.previewImage, "liveries")])
      .then(
        function (images) {
          return adminCall("rle_site_livery_create", {
            p_name: name,
            p_truck_id: input.truckId,
            p_creator_id: input.creatorId,
            p_pattern_image: images[0],
            p_preview_image: images[1],
            p_note: String(input.note || ""),
            p_password: String(input.password || ""),
          });
        },
        function (error) {
          return { ok: false, message: uploadErrorMessage(error) };
        }
      )
      .then(function (res) {
        if (res && res.ok) res.livery = res.id ? getLivery(res.id) : null;
        return res;
      });
  }

  function updateLivery(id, patch) {
    var livery = getLivery(id);
    if (!livery) return Promise.resolve({ ok: false, message: "Livery tidak ditemukan." });
    var data = patch || {};
    var name = data.name != null ? String(data.name).trim() : livery.name;
    if (!name) return Promise.resolve({ ok: false, message: "Nama livery wajib diisi." });
    var truckId = data.truckId != null ? data.truckId : livery.truckId;
    if (!getTruck(truckId)) return Promise.resolve({ ok: false, message: "Truk tidak ditemukan." });
    var creatorId = data.creatorId != null ? data.creatorId : livery.creatorId;
    if (!getCreator(creatorId)) return Promise.resolve({ ok: false, message: "Kreator tidak ditemukan." });
    var nextPattern = data.patternImage != null ? String(data.patternImage) : livery.patternImage || "";
    var nextPreview = data.previewImage != null ? String(data.previewImage) : livery.previewImage || "";
    var nextNote = data.note != null ? String(data.note) : livery.note || "";
    return Promise.all([uploadImage(nextPattern, "liveries"), uploadImage(nextPreview, "liveries")])
      .then(
        function (images) {
          return adminCall("rle_site_livery_update", {
            p_id: id,
            p_name: name,
            p_truck_id: truckId,
            p_creator_id: creatorId,
            p_pattern_image: images[0],
            p_preview_image: images[1],
            p_note: nextNote,
          });
        },
        function (error) {
          return { ok: false, message: uploadErrorMessage(error) };
        }
      )
      .then(function (res) {
        if (res && res.ok) res.livery = getLivery(id);
        return res;
      });
  }

  function deleteLivery(id) {
    if (!getLivery(id)) return Promise.resolve({ ok: false, message: "Livery tidak ditemukan." });
    return adminCall("rle_site_livery_delete", { p_id: id });
  }

  function setLiveryPassword(id, password) {
    if (!getLivery(id)) return Promise.resolve({ ok: false, message: "Livery tidak ditemukan." });
    return adminCall("rle_site_livery_password", { p_id: id, p_password: String(password || "") }).then(function (res) {
      if (res && res.ok) res.livery = getLivery(id);
      return res;
    });
  }

  /* ---------------- creator actions ---------------- */

  function addCreator(input) {
    var name = String(input.name || "").trim();
    var handle = String(input.handle || "")
      .trim()
      .replace(/^@/, "");
    if (!name) return Promise.resolve({ ok: false, message: "Nama kreator wajib diisi." });
    if (!handle) return Promise.resolve({ ok: false, message: "Username kreator wajib diisi." });
    var duplicate = state.creators.some(function (creator) {
      return String(creator.handle || "").toLowerCase() === handle.toLowerCase();
    });
    if (duplicate) return Promise.resolve({ ok: false, message: "Username itu sudah dipakai kreator lain." });
    return adminCall("rle_site_creator_create", {
      p_name: name,
      p_handle: handle,
      p_role: String(input.role || "Livery artist").trim() || "Livery artist",
      p_note: String(input.note || ""),
    }).then(function (res) {
      if (res && res.ok) res.creator = res.id ? getCreator(res.id) : null;
      return res;
    });
  }

  function updateCreator(id, input) {
    var creator = getCreator(id);
    if (!creator) return Promise.resolve({ ok: false, message: "Kreator tidak ditemukan." });
    var data = input || {};
    var name = String(data.name != null ? data.name : creator.name).trim();
    var handle = String(data.handle != null ? data.handle : creator.handle)
      .trim()
      .replace(/^@/, "");
    if (!name) return Promise.resolve({ ok: false, message: "Nama kreator wajib diisi." });
    if (!handle) return Promise.resolve({ ok: false, message: "Username kreator wajib diisi." });
    var duplicate = state.creators.some(function (other) {
      return other.id !== id && String(other.handle || "").toLowerCase() === handle.toLowerCase();
    });
    if (duplicate) return Promise.resolve({ ok: false, message: "Username itu sudah dipakai kreator lain." });
    return adminCall("rle_site_creator_update", {
      p_id: id,
      p_name: name,
      p_handle: handle,
      p_role: String(data.role != null ? data.role : creator.role).trim() || "Livery artist",
      p_note: String(data.note != null ? data.note : creator.note || ""),
    }).then(function (res) {
      if (res && res.ok) res.creator = getCreator(id);
      return res;
    });
  }

  function deleteCreator(id) {
    var creator = getCreator(id);
    if (!creator) return Promise.resolve({ ok: false, message: "Kreator tidak ditemukan." });
    var count = creatorLiveryCount(id);
    if (count > 0) {
      return Promise.resolve({
        ok: false,
        message: creator.name + " masih memegang " + count + " livery. Pindahkan livery ke kreator lain sebelum menghapus.",
      });
    }
    return adminCall("rle_site_creator_delete", { p_id: id });
  }

  /* ---------------- branding / admin ---------------- */

  function updateBranding(patch) {
    var data = patch || {};
    var hasLogo = Object.prototype.hasOwnProperty.call(data, "logo");
    var hasSlogan = Object.prototype.hasOwnProperty.call(data, "slogan");
    var hasInvite = Object.prototype.hasOwnProperty.call(data, "discordInvite");
    var logoPromise = hasLogo ? uploadImage(String(data.logo || ""), "branding") : Promise.resolve(null);
    return logoPromise
      .then(
        function (logoUrl) {
          return adminCall("rle_site_branding_update", {
            p_logo: hasLogo ? logoUrl : null,
            p_slogan: hasSlogan ? String(data.slogan || "") : null,
            p_invite: hasInvite ? String(data.discordInvite || "") : null,
          });
        },
        function (error) {
          return { ok: false, message: uploadErrorMessage(error) };
        }
      );
  }

  function changeAdminPassword(current, next) {
    return adminCall("rle_site_admin_password", {
      p_current: String(current || ""),
      p_next: String(next || ""),
    });
  }

  function resetDemo() {
    return adminCall("rle_site_reset", {});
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

  /* ---------------- boot ---------------- */

  refresh().then(
    function () {
      readyResolve(true);
    },
    function () {
      readyResolve(false);
    }
  );
  startSync();

  window.RLEStore = {
    get state() {
      return state;
    },
    get syncError() {
      return syncError;
    },
    ready: ready,
    refresh: refresh,
    stats: stats,
    hasPassword: hasPassword,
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
    uid: uid,
    esc: esc,
    initials: initials,
    maskPassword: maskPassword,
    formatDate: formatDate,
    timeAgo: timeAgo,
    copyText: copyText,
  };
})();
