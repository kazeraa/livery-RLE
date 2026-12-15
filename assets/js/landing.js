/* =========================================================
   RLE landing page behaviour
   Rendering, filters, livery showcase, password gate, parallax.
   ========================================================= */

(function () {
  "use strict";

  var S = window.RLEStore;
  var UI = window.RLEUI;
  var T = window.RLETruck;

  var activeBrand = "Semua";
  var liveryTruckFilter = "";
  var currentLivery = null;
  var currentTruckId = null;
  var pendingPasswordLivery = null;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safeColor(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(value || "")) ? value : fallback;
  }

  function patternLabel(key) {
    return (T.patterns && T.patterns[key]) || key || "Surge";
  }

  function liveryVisual(truck, livery, options) {
    if (livery && livery.previewImage) {
      return T.preview(livery, truck, options);
    }
    return T.photo(truck, livery, options);
  }

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function brandForTruck(truck) {
    return truck.brand;
  }

  function signatureLivery(truck) {
    return {
      name: "RLE Signature",
      pattern: "surge",
      colorA: truck.accent,
      colorB: "#1a0a2e",
      accent: "#e9d5ff",
    };
  }

  /* ---------------- hero ---------------- */

  function renderHero() {
    var liveries = S.sortedLiveries();
    var featured =
      S.getLivery("l-violet-surge") ||
      liveries.find(function (item) {
        return item.truckId === "man-tgx";
      }) ||
      liveries[0];

    var truck = featured ? S.getTruck(featured.truckId) : S.getTruck("man-tgx");
    if (!truck) truck = S.state.trucks[0];
    if (!truck) return;

    var visual = featured || signatureLivery(truck);
    var creator = featured ? S.getCreator(featured.creatorId) : null;

    $("#heroTruck").innerHTML = liveryVisual(truck, visual, {
      eager: true,
      tag: true,
      alt:
        "Tampilan livery " + visual.name + " di " + truck.full,
    });
    $("#heroTruckLabel").textContent = visual.name + " · " + truck.full;
    var heroPalette = $("#heroPalette");
    if (heroPalette) {
      heroPalette.innerHTML =
        '<span class="hero-visual-note">' +
        (visual.previewImage ? "Preview livery" : "Foto unit asli") +
        "</span>";
    }
    $("#floatChipIcon").innerHTML = UI.icon("truck", 17);

    var stats = S.stats();
    var countMap = {
      "[data-count-liveries]": stats.liveries,
      "[data-count-trucks]": stats.trucks,
      "[data-count-creators]": stats.creators,
    };
    Object.keys(countMap).forEach(function (selector) {
      var node = $(selector);
      if (node) node.textContent = countMap[selector];
    });
  }

  /* ---------------- fleet ---------------- */

  function truckVisual(truck) {
    var own = S.sortedLiveries().find(function (livery) {
      return livery.truckId === truck.id;
    });
    var livery = own || signatureLivery(truck);
    return {
      markup: T.photo(truck, livery, {
        alt: "Foto unit " + truck.full + " untuk livery " + livery.name,
      }),
      livery: livery,
    };
  }

  function renderBrandFilters() {
    var brands = ["Semua"];
    S.state.trucks.forEach(function (truck) {
      if (brands.indexOf(truck.brand) === -1) brands.push(truck.brand);
    });
    $("#brandFilters").innerHTML = brands
      .map(function (brand) {
        return (
          '<button class="filter-chip" type="button" data-brand="' +
          S.esc(brand) +
          '" aria-pressed="' +
          (brand === activeBrand ? "true" : "false") +
          '">' +
          S.esc(brand) +
          "</button>"
        );
      })
      .join("");
  }

  function renderFleet() {
    var rail = $("#truckRail");
    var trucks = S.state.trucks.filter(function (truck) {
      return activeBrand === "Semua" || truck.brand === activeBrand;
    });

    if (!trucks.length) {
      rail.innerHTML =
        '<div class="empty-state grid-empty"><span class="empty-icon">' +
        UI.icon("truck", 22) +
        "</span><h3>Belum ada model</h3><p>Tidak ada truk untuk merek ini.</p></div>";
      $("#fleetCount").textContent = "0";
      return;
    }

    rail.innerHTML = trucks
      .map(function (truck, index) {
        var visual = truckVisual(truck);
        var liveryCount = S.truckLiveryCount(truck.id);
        return (
          '<button class="truck-card" type="button" data-truck-id="' +
          S.esc(truck.id) +
          '" data-brand="' +
          S.esc(truck.brand) +
          '" style="--accent:' +
          safeColor(truck.accent, "#8b5cf6") +
          '" aria-label="Lihat livery untuk ' +
          S.esc(truck.full) +
          '">' +
          '<span class="truck-card-visual">' +
          '<span class="truck-card-index">' +
          String(index + 1).padStart(2, "0") +
          " / " +
          String(trucks.length).padStart(2, "0") +
          "</span>" +
          visual.markup +
          "</span>" +
          '<span class="truck-card-body">' +
          "<span>" +
          '<span class="truck-brand">' +
          S.esc(truck.brand) +
          "</span>" +
          '<span class="truck-model">' +
          S.esc(truck.model) +
          "</span>" +
          "</span>" +
          '<span class="truck-card-meta">' +
          '<span class="truck-livery-count">' +
          (liveryCount ? liveryCount + " livery" : "livery contoh") +
          "</span>" +
          '<span class="truck-card-cta">Lihat livery ' +
          UI.icon("arrow-up-right", 13) +
          "</span>" +
          "</span>" +
          "</span>" +
          "</button>"
        );
      })
      .join("");
    $("#fleetCount").textContent = trucks.length;
    updateRailButtons();
  }

  function scrollRail(direction) {
    var rail = $("#truckRail");
    if (!rail) return;
    rail.scrollBy({ left: direction * Math.max(300, rail.clientWidth * 0.72), behavior: reducedMotion ? "auto" : "smooth" });
  }

  function updateRailButtons() {
    var rail = $("#truckRail");
    if (!rail) return;
    var prev = $("#fleetPrev");
    var next = $("#fleetNext");
    if (!prev || !next) return;
    var max = rail.scrollWidth - rail.clientWidth - 2;
    prev.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft >= max;
  }

  /* ---------------- livery collection ---------------- */

  function passwordStatus(livery) {
    if (!S.hasPassword(livery)) {
      return { className: "tag-warning", label: "Belum ada password", icon: "key" };
    }
    if (S.canViewPasswords(S.getSession())) {
      return { className: "tag-success", label: "Password siap", icon: "unlock" };
    }
    return { className: "tag-accent", label: "Khusus member", icon: "lock" };
  }

  function renderLiveryFilter() {
    var select = $("#liveryTruckFilter");
    var current = select.value;
    select.innerHTML =
      '<option value="">Semua truk</option>' +
      S.state.trucks
        .map(function (truck) {
          return '<option value="' + S.esc(truck.id) + '">' + S.esc(truck.full) + "</option>";
        })
        .join("");
    select.value = liveryTruckFilter || current || "";
    if (select.value !== liveryTruckFilter) select.value = liveryTruckFilter;
  }

  function renderLiveries() {
    var grid = $("#liveryGrid");
    var session = S.getSession();
    var list = S.sortedLiveries().filter(function (livery) {
      return !liveryTruckFilter || livery.truckId === liveryTruckFilter;
    });

    renderLiveryFilter();
    $("#liveryCount").textContent = list.length + " livery";

    if (!list.length) {
      grid.innerHTML =
        '<div class="empty-state grid-empty">' +
        '<span class="empty-icon">' +
        UI.icon("palette", 22) +
        "</span>" +
        "<h3>Belum ada livery di sini</h3>" +
        "<p>Filter truk ini belum punya koleksi. Coba truk lain atau reset filter.</p>" +
        '<button class="btn btn-outline btn-sm" type="button" data-reset-livery-filter>Lihat semua livery</button>' +
        "</div>";
      return;
    }

    grid.innerHTML = list
      .map(function (livery, index) {
        var truck = S.getTruck(livery.truckId);
        var creator = S.getCreator(livery.creatorId);
        if (!truck) return "";
        var status = passwordStatus(livery);
        var canSee = S.canViewPasswords(session);
        var hasPassword = S.hasPassword(livery);
        var locked = hasPassword && !canSee;
        var passwordButton;
        if (!hasPassword) {
          passwordButton =
            '<button class="btn btn-outline btn-sm" type="button" disabled aria-label="Password livery ini belum tersedia">Belum dirilis</button>';
        } else if (locked) {
          passwordButton =
            '<button class="btn btn-primary btn-sm" type="button" data-join-password="' +
            S.esc(livery.id) +
            '">' +
            UI.icon("lock", 13) +
            " Ambil password</button>";
        } else {
          passwordButton =
            '<button class="btn btn-primary btn-sm" type="button" data-open-livery="' +
            S.esc(livery.id) +
            '" data-focus-password="true">' +
            UI.icon("unlock", 13) +
            " Buka password</button>";
        }

        return (
          '<article class="livery-card ' +
          (locked ? "is-locked" : "") +
          '">' +
          '<div class="livery-visual">' +
          '<div class="livery-visual-top">' +
          '<span class="livery-index">L' +
          String(index + 1).padStart(2, "0") +
          "</span>" +
          '<span class="tag ' +
          status.className +
          '">' +
          UI.icon(status.icon, 12) +
          " " +
          status.label +
          "</span>" +
          "</div>" +
          '<button class="livery-visual-btn" type="button" data-open-livery="' +
          S.esc(livery.id) +
          '" aria-label="Lihat ' +
          S.esc(livery.name) +
          " di truk " +
          S.esc(truck.full) +
          '">' +
          liveryVisual(truck, livery, {
            alt: "Tampilan livery " + livery.name + " di " + truck.full,
          }) +
          "</button>" +
          "</div>" +
          '<div class="livery-body">' +
          '<div class="livery-title-row"><div>' +
          '<h3 class="livery-name">' +
          S.esc(livery.name) +
          "</h3>" +
          '<p class="livery-truck">' +
          S.esc(truck.full) +
          "</p>" +
          "</div></div>" +
          '<div class="livery-creator">' +
          '<span class="livery-creator-mark" aria-hidden="true">' +
          S.esc(S.initials(creator ? creator.name : "RLE")) +
          "</span>" +
          "<span>" +
          S.esc(creator ? creator.name : "RLE Studio") +
          ' <span class="livery-creator-handle">@' +
          S.esc(creator ? creator.handle : "rle") +
          "</span></span>" +
          "</div>" +
          '<div class="livery-actions">' +
          '<button class="btn btn-outline btn-sm" type="button" data-open-livery="' +
          S.esc(livery.id) +
          '">Lihat di truk</button>' +
          passwordButton +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  /* ---------------- livery showcase modal ---------------- */

  function openLivery(id, truckId, revealPassword) {
    var livery = S.getLivery(id);
    if (!livery) {
      UI.toast({ title: "Livery tidak ditemukan", message: "Mungkin sudah dihapus admin.", type: "error" });
      return;
    }
    var session = S.getSession();
    var canSee = S.canViewPasswords(session);
    var selectedTruck = S.getTruck(truckId || livery.truckId) || S.state.trucks[0];
    var creator = S.getCreator(livery.creatorId);
    var reveal = Boolean(revealPassword && canSee);
    currentLivery = livery;
    currentTruckId = selectedTruck ? selectedTruck.id : livery.truckId;
    var previewMode = "photo";
    var hasPattern = Boolean(livery.patternImage || livery.pattern);
    var hasPreview = Boolean(livery.previewImage);
    var showTruckChips = !hasPreview && !livery.patternImage;

    function previewMedia(truck, mode) {
      if (!truck) return "";
      if (mode === "schematic") {
        if (livery.patternImage) return T.patternArt(livery, { eager: true });
        if (livery.pattern) {
          return T.build(truck, livery, { creatorHandle: creator ? creator.handle : "" });
        }
        return "";
      }
      if (hasPreview) return T.preview(livery, truck, { eager: true, tag: Boolean(truck) });
      return T.photo(truck, livery, {
        tag: true,
        eager: true,
        alt: "Foto unit " + truck.full + " untuk livery " + livery.name,
      });
    }

    function modeLabel(mode) {
      if (mode === "schematic") return livery.patternImage ? "gambar pola" : "skema livery";
      return hasPreview ? "preview livery" : "foto unit";
    }

    function previewMarkup(truck) {
      if (!truck) return "";
      return (
        '<div class="showcase-preview" id="showcasePreview">' +
        '<div class="showcase-preview-top">' +
        '<span class="tag tag-accent" id="showcaseBrand">' +
        UI.icon("truck", 12) +
        " " +
        S.esc(truck.brand) +
        "</span>" +
        '<div class="preview-modes" role="group" aria-label="Mode pratinjau">' +
        '<button class="preview-mode is-active" type="button" data-preview-mode="photo" aria-pressed="true">' +
        (hasPreview ? "Hasil" : "Foto") +
        "</button>" +
        (hasPattern
          ? '<button class="preview-mode" type="button" data-preview-mode="schematic" aria-pressed="false">Skema</button>'
          : "") +
        "</div>" +
        "</div>" +
        '<div class="showcase-truck" id="showcaseTruck">' +
        previewMedia(truck, previewMode) +
        "</div>" +
        '<p class="showcase-caption"><span>' +
        S.esc(truck.full) +
        "</span><span>" +
        S.esc(livery.name + " · " + modeLabel(previewMode)) +
        "</span></p>" +
        "</div>"
      );
    }

    function chipsMarkup() {
      return S.state.trucks
        .map(function (truck) {
          return (
            '<button class="truck-chip ' +
            (truck.id === currentTruckId ? "is-active" : "") +
            '" type="button" data-showcase-truck="' +
            S.esc(truck.id) +
            '" aria-pressed="' +
            (truck.id === currentTruckId ? "true" : "false") +
            '">' +
            S.esc(truck.brand) +
            " " +
            S.esc(truck.model) +
            "</button>"
          );
        })
        .join("");
    }

    function passwordMarkup(showPlain) {
      if (!S.hasPassword(livery)) {
        return (
          '<div class="password-box is-empty">' +
          '<div class="password-box-head">' +
          UI.icon("key", 16) +
          "<strong>Password belum dirilis</strong>" +
          "</div>" +
          "<p>Admin belum menetapkan password untuk livery ini. Cek kembali setelah ada pembaruan dari kru.</p>" +
          "</div>"
        );
      }
      if (!canSee) {
        return (
          '<div class="password-box is-locked">' +
          '<div class="password-box-head">' +
          UI.icon("lock", 16) +
          "<strong>Password khusus member</strong>" +
          "</div>" +
          "<p>Verifikasi Discord dulu untuk membuka password " +
          S.esc(livery.name) +
          ". Password tidak ditampilkan ke pengunjung biasa.</p>" +
          '<button class="btn btn-primary btn-block" type="button" data-modal-join>Verifikasi Discord</button>' +
          "</div>"
        );
      }
      return (
        '<div class="password-box is-open">' +
        '<div class="password-box-head">' +
        UI.icon("unlock", 16) +
        "<strong>Akses password</strong>" +
        '<span class="tag tag-success">' +
        UI.icon("shield", 11) +
        " Member</span>" +
        "</div>" +
        '<div class="password-value" data-password-value>' +
        (showPlain ? S.esc(livery.password) : S.maskPassword()) +
        "</div>" +
        '<div class="password-actions">' +
        '<button class="btn btn-outline btn-sm" type="button" data-reveal-password aria-pressed="' +
        (showPlain ? "true" : "false") +
        '">' +
        UI.icon(showPlain ? "eye-off" : "eye", 14) +
        " " +
        (showPlain ? "Sembunyikan" : "Tampilkan") +
        "</button>" +
        '<button class="btn btn-primary btn-sm" type="button" data-copy-password>' +
        UI.icon("copy", 14) +
        " Salin password</button>" +
        "</div>" +
        '<p class="password-note">Jangan bagikan password di luar kru RLE. Kredit pembuat wajib tetap ada.</p>' +
        "</div>"
      );
    }

    var body =
      '<div class="showcase">' +
      '<div class="showcase-left">' +
      previewMarkup(selectedTruck) +
      (showTruckChips
        ? '<p class="modal-subhead showcase-subhead">Tampilkan di model lain</p>' +
          '<div class="truck-chips" aria-label="Pilih model truk">' +
          chipsMarkup() +
          "</div>"
        : "") +
      "</div>" +
      '<div class="showcase-details">' +
      '<div class="showcase-meta">' +
      '<span class="tag">' +
      UI.icon("clock", 12) +
      " " +
      S.esc(S.formatDate(livery.createdAt)) +
      "</span>" +
      (hasPattern
        ? '<span class="tag">' +
          UI.icon("image", 12) +
          " " +
          S.esc(livery.patternImage ? "Gambar pola" : "Skema " + patternLabel(livery.pattern)) +
          "</span>"
        : "") +
      "</div>" +
      '<p class="showcase-note">' +
      (livery.note ? S.esc(livery.note) : "Livery RLE siap dipasang di model truk yang tersedia.") +
      "</p>" +
      '<div class="creator-card">' +
      '<span class="creator-avatar">' +
      S.esc(S.initials(creator ? creator.name : "RLE")) +
      "</span>" +
      '<div><span class="creator-label">Dibuat oleh</span><strong>' +
      S.esc(creator ? creator.name : "RLE Studio") +
      '</strong><span class="creator-handle">@' +
      S.esc(creator ? creator.handle : "rle") +
      " · " +
      S.esc(creator ? creator.role : "Studio") +
      "</span></div>" +
      "</div>" +
      '<div id="showcasePassword">' +
      passwordMarkup(reveal) +
      "</div>" +
      '<p class="showcase-footnote">' +
      (hasPreview
        ? "Tab Hasil menampilkan gambar livery resmi dari RLE. " +
          (hasPattern ? "Tab Skema menunjukkan gambar pola yang dipakai." : "") +
          "Foto unit game tetap dipakai di halaman armada."
        : "Tab Foto menampilkan unit asli dari game tanpa perubahan warna. Tab Skema menunjukkan pola livery. Model truk bisa diganti lewat tombol di sebelah kiri.") +
      "</p>" +
      "</div>" +
      "</div>";

    UI.openModal({
      title: S.esc(livery.name),
      subtitle: "Dilihat pada " + S.esc(selectedTruck ? selectedTruck.full : "armada RLE"),
      body: body,
      size: "wide",
      onOpen: function (panel) {
        function refresh() {
          var truck = S.getTruck(currentTruckId);
          var media = panel.querySelector(".showcase-truck");
          media.innerHTML = previewMedia(truck, previewMode);
          var caption = panel.querySelector(".showcase-caption");
          caption.innerHTML =
            "<span>" +
            S.esc(truck.full) +
            "</span><span>" +
            S.esc(livery.name + " · " + modeLabel(previewMode)) +
            "</span>";
          var brandTag = panel.querySelector("#showcaseBrand");
          if (brandTag) brandTag.innerHTML = UI.icon("truck", 12) + " " + S.esc(truck.brand);
          panel.querySelectorAll("[data-showcase-truck]").forEach(function (chip) {
            var active = chip.getAttribute("data-showcase-truck") === currentTruckId;
            chip.classList.toggle("is-active", active);
            chip.setAttribute("aria-pressed", active ? "true" : "false");
          });
          panel.querySelectorAll("[data-preview-mode]").forEach(function (button) {
            var active = button.getAttribute("data-preview-mode") === previewMode;
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", active ? "true" : "false");
          });
          var subtitle = panel.closest(".modal").querySelector(".modal-head p");
          if (subtitle) subtitle.textContent = "Dilihat pada " + truck.full;
        }

        panel.addEventListener("click", function (event) {
          var chip = event.target.closest("[data-showcase-truck]");
          if (chip) {
            currentTruckId = chip.getAttribute("data-showcase-truck");
            refresh();
            return;
          }

          var modeButton = event.target.closest("[data-preview-mode]");
          if (modeButton) {
            previewMode = modeButton.getAttribute("data-preview-mode");
            refresh();
            return;
          }

          if (event.target.closest("[data-modal-join]")) {
            UI.openJoin({
              onDone: function () {
                openLivery(livery.id, currentTruckId, true);
              },
            });
            return;
          }

          var revealBtn = event.target.closest("[data-reveal-password]");
          if (revealBtn) {
            var plain = revealBtn.getAttribute("aria-pressed") === "true";
            var value = panel.querySelector("[data-password-value]");
            revealBtn.setAttribute("aria-pressed", plain ? "false" : "true");
            value.textContent = plain ? S.maskPassword() : livery.password;
            revealBtn.innerHTML = UI.icon(plain ? "eye" : "eye-off", 14) + " " + (plain ? "Tampilkan" : "Sembunyikan");
            return;
          }

          if (event.target.closest("[data-copy-password]")) {
            S.copyText(livery.password)
              .then(function () {
                UI.toast({ title: "Password disalin", message: livery.name + " siap dipasang.", type: "success" });
              })
              .catch(function () {
                UI.toast({ title: "Gagal menyalin", message: "Salin password secara manual.", type: "error" });
              });
          }
        });
      },
    });
  }

  /* ---------------- crew ---------------- */

  function renderCrew() {
    var list = $("#crewList");
    if (!S.state.creators.length) {
      list.innerHTML = '<li class="crew-empty">Belum ada kreator. Admin bisa menambah dari dashboard.</li>';
      return;
    }
    list.innerHTML = S.state.creators
      .map(function (creator, index) {
        var count = S.creatorLiveryCount(creator.id);
        return (
          '<li class="crew-row">' +
          '<span class="crew-index">' +
          String(index + 1).padStart(2, "0") +
          "</span>" +
          '<span class="crew-avatar" aria-hidden="true">' +
          S.esc(S.initials(creator.name)) +
          "</span>" +
          '<span class="crew-info"><strong>' +
          S.esc(creator.name) +
          "</strong><span>@" +
          S.esc(creator.handle) +
          " · <em>" +
          S.esc(creator.role) +
          "</em></span></span>" +
          '<span class="crew-side-meta">' +
          '<span class="crew-role">' +
          S.esc(creator.role) +
          "</span>" +
          '<span class="crew-count">' +
          count +
          " livery</span>" +
          "</span>" +
          "</li>"
        );
      })
      .join("");
  }

  /* ---------------- session UI ---------------- */

  function updateSessionUI() {
    var session = S.getSession();
    $all("[data-dashboard-link]").forEach(function (link) {
      if (session && session.role === "admin") link.textContent = "Dashboard admin";
      else if (session && session.role === "member") link.textContent = "Dashboard member";
      else link.textContent = link.classList.contains("nav-login") ? "Masuk" : "Dashboard";
    });

    var stateTag = $("#communityState");
    var joinBtn = $("#communityJoin");
    if (session) {
      stateTag.textContent = session.role === "admin" ? "Admin aktif" : "Member @" + session.name;
      stateTag.className = "tag tag-success";
      joinBtn.textContent = "Buka dashboard dan kelola akses";
    } else {
      stateTag.textContent = "Belum terhubung";
      stateTag.className = "tag tag-accent";
      joinBtn.textContent = "Join Discord dan verifikasi";
    }
    $("#discordMark").innerHTML = UI.icon("discord", 24);
    $("#floatChipIcon").innerHTML = UI.icon("truck", 17);
  }

  /* ---------------- parallax + tilt ---------------- */

  var parallaxNodes = [];
  var pointer = { x: 0.5, y: 0.5 };
  var ticking = false;

  function collectParallax() {
    parallaxNodes = $all("[data-parallax]").map(function (node) {
      return { node: node, speed: parseFloat(node.getAttribute("data-parallax")) || 0 };
    });
  }

  function applyParallax() {
    ticking = false;
    if (reducedMotion) return;
    var y = window.scrollY;
    var nx = pointer.x - 0.5;
    var ny = pointer.y - 0.5;
    parallaxNodes.forEach(function (item) {
      var shift = y * item.speed;
      item.node.style.setProperty("--py", shift.toFixed(1) + "px");
      item.node.style.setProperty("--mx", (nx * 12).toFixed(1) + "px");
      item.node.style.setProperty("--my", (ny * 8).toFixed(1) + "px");
    });
  }

  function requestParallax() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(applyParallax);
  }

  function setupTilt() {
    var stage = $(".hero-stage");
    var truck = $("#heroTruckWrap");
    if (!stage || !truck || reducedMotion || !window.matchMedia("(hover: hover)").matches) return;
    stage.addEventListener("pointermove", function (event) {
      var rect = stage.getBoundingClientRect();
      var nx = (event.clientX - rect.left) / rect.width - 0.5;
      var ny = (event.clientY - rect.top) / rect.height - 0.5;
      truck.style.setProperty("--tilt-y", (nx * 5).toFixed(2) + "deg");
      truck.style.setProperty("--tilt-x", (-ny * 4).toFixed(2) + "deg");
      pointer.x = (event.clientX / window.innerWidth) || 0.5;
      pointer.y = (event.clientY / window.innerHeight) || 0.5;
      requestParallax();
    });
    stage.addEventListener("pointerleave", function () {
      truck.style.setProperty("--tilt-y", "0deg");
      truck.style.setProperty("--tilt-x", "0deg");
    });
  }

  function setupReveal() {
    var nodes = $all(".reveal");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      nodes.forEach(function (node) {
        node.classList.add("is-in");
      });
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    nodes.forEach(function (node) {
      observer.observe(node);
    });
  }

  /* ---------------- navigation ---------------- */

  function setupHeader() {
    var header = $("#siteHeader");
    var toggle = $("#navToggle");
    var nav = $("#primaryNav");

    function updateHeader() {
      header.classList.toggle("is-scrolled", window.scrollY > 18);
    }

    function closeNav() {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Buka menu navigasi");
    }

    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (event.target.closest("#primaryNav") || event.target.closest("#navToggle")) return;
      closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        toggle.focus();
      }
    });
  }

  function setupMarquee() {
    var marquee = $("#sloganMarquee");
    var button = $("#marqueePause");
    if (!marquee || !button) return;
    var paused = reducedMotion;
    if (paused) {
      marquee.classList.add("is-paused");
      button.setAttribute("aria-pressed", "true");
      button.setAttribute("aria-label", "Putar teks berjalan");
    }
    button.addEventListener("click", function () {
      paused = !paused;
      marquee.classList.toggle("is-paused", paused);
      button.setAttribute("aria-pressed", paused ? "true" : "false");
      button.setAttribute("aria-label", paused ? "Putar teks berjalan" : "Jeda teks berjalan");
    });
  }

  /* ---------------- interactions ---------------- */

  function setupInteractions() {
    $("#brandFilters").addEventListener("click", function (event) {
      var chip = event.target.closest("[data-brand]");
      if (!chip) return;
      activeBrand = chip.getAttribute("data-brand");
      renderBrandFilters();
      renderFleet();
      $("#truckRail").scrollTo({ left: 0, behavior: reducedMotion ? "auto" : "smooth" });
    });

    $("#truckRail").addEventListener("click", function (event) {
      var card = event.target.closest("[data-truck-id]");
      if (!card) return;
      liveryTruckFilter = card.getAttribute("data-truck-id");
      renderLiveries();
      document.getElementById("livery").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      UI.toast({
        title: "Filter livery aktif",
        message: "Menampilkan livery untuk " + S.getTruck(liveryTruckFilter).full + ".",
        type: "info",
      });
    });

    $("#truckRail").addEventListener(
      "scroll",
      function () {
        updateRailButtons();
      },
      { passive: true }
    );

    $("#fleetPrev").addEventListener("click", function () {
      scrollRail(-1);
    });
    $("#fleetNext").addEventListener("click", function () {
      scrollRail(1);
    });

    $("#liveryTruckFilter").addEventListener("change", function (event) {
      liveryTruckFilter = event.target.value;
      renderLiveries();
    });

    $("#liveryGrid").addEventListener("click", function (event) {
      var reset = event.target.closest("[data-reset-livery-filter]");
      if (reset) {
        liveryTruckFilter = "";
        renderLiveries();
        return;
      }

      var join = event.target.closest("[data-join-password]");
      if (join) {
        pendingPasswordLivery = join.getAttribute("data-join-password");
        UI.openJoin({
          onDone: function () {
            updateSessionUI();
            renderLiveries();
            if (pendingPasswordLivery) openLivery(pendingPasswordLivery, null, true);
            pendingPasswordLivery = null;
          },
        });
        return;
      }

      var open = event.target.closest("[data-open-livery]");
      if (open) {
        openLivery(
          open.getAttribute("data-open-livery"),
          null,
          open.getAttribute("data-focus-password") === "true"
        );
      }
    });

    $all("[data-open-join]").forEach(function (button) {
      button.addEventListener("click", function () {
        UI.openJoin({
          onDone: function () {
            updateSessionUI();
            renderLiveries();
          },
        });
      });
    });

    $("#communityJoin").addEventListener("click", function () {
      var session = S.getSession();
      if (session) {
        window.location.href = "dashboard.html";
        return;
      }
      UI.openJoin({
        onDone: function () {
          updateSessionUI();
          renderLiveries();
        },
      });
    });
  }

  /* ---------------- boot ---------------- */

  function renderAll() {
    UI.applyBranding();
    updateSessionUI();
    renderHero();
    renderBrandFilters();
    renderFleet();
    renderLiveries();
    renderCrew();
    renderLiveryFilter();
  }

  function boot(loaded) {
    booted = true;
    UI.applyBranding();
    renderHero();
    renderBrandFilters();
    renderFleet();
    renderLiveries();
    renderCrew();
    updateSessionUI();
    setupHeader();
    setupMarquee();
    setupInteractions();
    setupReveal();
    setupTilt();
    collectParallax();
    setupParallaxListeners();
    requestParallax();
    if (loaded === false) {
      UI.toast({
        title: "Data situs belum termuat",
        message: "Kamu sedang melihat data bawaan karena server tidak bisa dihubungi. Periksa koneksi lalu muat ulang halaman.",
        type: "error",
      });
    }
  }

  function setupParallaxListeners() {
    if (reducedMotion) return;
    window.addEventListener("scroll", requestParallax, { passive: true });
    window.addEventListener("resize", function () {
      collectParallax();
      requestParallax();
    });
    if (window.matchMedia("(hover: hover)").matches) {
      window.addEventListener(
        "pointermove",
        function (event) {
          pointer.x = event.clientX / window.innerWidth;
          pointer.y = event.clientY / window.innerHeight;
          requestParallax();
        },
        { passive: true }
      );
    }
  }

  var booted = false;

  document.addEventListener("rle:change", function () {
    if (booted) renderAll();
  });

  document.addEventListener("rle:session", function () {
    updateSessionUI();
    renderLiveries();
  });

  window.addEventListener("pageshow", function (event) {
    if (event.persisted && booted) renderAll();
  });

  S.ready.then(boot);
})();
