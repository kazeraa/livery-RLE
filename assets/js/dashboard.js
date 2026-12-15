/* =========================================================
   RLE dashboard behaviour
   Admin workspace and member workspace share the shell but
   not the menu, the views, or the actions.
   ========================================================= */

(function () {
  "use strict";

  var S = window.RLEStore;
  var UI = window.RLEUI;
  var T = window.RLETruck;

  var VIEWS = {
    admin: [
      { id: "overview", label: "Ringkasan", icon: "dashboard", group: "Kelola" },
      { id: "liveries", label: "Livery", icon: "palette", group: "Kelola", count: "liveries" },
      { id: "creators", label: "Kru", icon: "users", group: "Kelola", count: "creators" },
      { id: "fleet", label: "Armada", icon: "truck", group: "Kelola", count: "trucks" },
      { id: "settings", label: "Branding", icon: "settings", group: "Situs" },
    ],
    member: [
      { id: "overview", label: "Ringkasan", icon: "dashboard", group: "Ruang member" },
      { id: "collection", label: "Koleksi Livery", icon: "palette", group: "Ruang member", count: "liveries" },
      { id: "guide", label: "Panduan", icon: "info", group: "Bantuan" },
      { id: "community", label: "Komunitas", icon: "discord", group: "Bantuan" },
    ],
  };

  var ROLES = ["Founder", "Livery artist", "Painter", "Designer", "Moderator", "Studio"];

  var currentView = null;
  var liveryQuery = "";
  var liveryTruck = "";
  var liverySort = "new";
  var creatorQuery = "";
  var memberQuery = "";
  var memberTruck = "";
  var shellMounted = false;
  var viewSeq = 0;
  var SIDE_KEY = "rle:side:collapsed";

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return S.esc(value);
  }

  function icon(name, size) {
    return UI.icon(name, size);
  }

  function signatureFor(truck) {
    return {
      name: "RLE Signature",
      pattern: "surge",
      colorA: truck.accent,
      colorB: "#1a0a2e",
      accent: "#e9d5ff",
    };
  }

  function truckArt(truck, livery, options) {
    if (!truck) return "";
    return T.photo(truck, livery || signatureFor(truck), Object.assign({
      alt: "Foto unit " + truck.full + (livery ? " untuk livery " + livery.name : ""),
    }, options || {}));
  }

  function liveryArt(truck, livery, options) {
    if (livery && livery.previewImage) {
      return T.preview(livery, truck, options);
    }
    return truckArt(truck, livery, options);
  }

  function readLiveryImage(file, options) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error("Pilih file gambar dulu."));
        return;
      }
      if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
        reject(new Error("Format harus PNG, JPG, atau WebP."));
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        reject(new Error("Ukuran file maksimal 4 MB."));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Gagal membaca file gambar."));
      };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () {
          reject(new Error("Gambar tidak bisa dibuka."));
        };
        img.onload = function () {
          var maxSide = (options && options.maxSide) || 1200;
          var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var data = canvas.toDataURL("image/webp", 0.82);
          if (data.indexOf("data:image/webp") !== 0) {
            data = canvas.toDataURL("image/jpeg", 0.82);
          }
          resolve(data);
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function patternLabel(key) {
    return (T.patterns && T.patterns[key]) || key || "Surge";
  }

  function errorNode(node, message) {
    if (!node) return;
    if (!node.querySelector("span")) {
      node.innerHTML = icon("alert", 15) + "<span></span>";
    }
    node.querySelector("span").textContent = message || "";
    node.classList.toggle("is-visible", Boolean(message));
  }

  function toast(title, message, type) {
    UI.toast({ title: title, message: message, type: type || "info" });
  }

  function randomPassword() {
    var words = ["SURGE", "CLAW", "AURORA", "CIRCUIT", "SPLIT", "VELOCITY"];
    var word = words[Math.floor(Math.random() * words.length)];
    var number = Math.floor(10 + Math.random() * 89);
    return "RLE-" + word + "-" + number;
  }

  function setTop(meta) {
    var session = S.getSession();
    $("#topEyebrow").textContent = session && session.role === "admin" ? "Workspace admin" : "Ruang member";
    $("#topTitle").textContent = meta.label;
    document.title = meta.label + " · RLE Workspace";
  }

  /* ---------------- login ---------------- */

  function renderLoginTruck() {
    var liveries = S.sortedLiveries();
    var featured = liveries[0];
    var truck = featured ? S.getTruck(featured.truckId) : S.state.trucks[0];
    var target = $("#loginTruck");
    if (!target || !truck) return;
    target.innerHTML = T.photo(truck, featured || signatureFor(truck), {
      eager: true,
      tag: true,
      alt: "Foto unit " + truck.full + (featured ? " untuk livery " + featured.name : ""),
    });
  }

  function selectLoginTab(which) {
    var adminTab = $("#adminTab");
    var memberTab = $("#memberTab");
    var adminPanel = $("#adminPanel");
    var memberPanel = $("#memberPanel");
    var isAdmin = which !== "member";
    adminTab.classList.toggle("is-active", isAdmin);
    memberTab.classList.toggle("is-active", !isAdmin);
    adminTab.setAttribute("aria-selected", isAdmin ? "true" : "false");
    memberTab.setAttribute("aria-selected", isAdmin ? "false" : "true");
    adminTab.tabIndex = isAdmin ? 0 : -1;
    memberTab.tabIndex = isAdmin ? -1 : 0;
    adminPanel.hidden = !isAdmin;
    memberPanel.hidden = isAdmin;
    errorNode($("#adminError"), "");
    errorNode($("#memberError"), "");
  }

  function setupLogin() {
    renderLoginTruck();

    var adminTab = $("#adminTab");
    var memberTab = $("#memberTab");
    adminTab.addEventListener("click", function () {
      selectLoginTab("admin");
    });
    memberTab.addEventListener("click", function () {
      selectLoginTab("member");
    });
    [adminTab, memberTab].forEach(function (tab) {
      tab.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        var next = tab === adminTab ? memberTab : adminTab;
        next.focus();
        next.click();
      });
    });

    $all("[data-toggle-password]").forEach(function (button) {
      button.innerHTML = icon("eye", 17);
      button.addEventListener("click", function () {
        var input = document.getElementById(button.getAttribute("data-toggle-password"));
        if (!input) return;
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        button.innerHTML = icon(show ? "eye-off" : "eye", 17);
        button.setAttribute("aria-label", show ? "Sembunyikan password" : "Tampilkan password");
      });
    });

    $("#adminPanel").addEventListener("submit", function (event) {
      event.preventDefault();
      var user = $("#adminUser").value;
      var pass = $("#adminPass").value;
      var submit = $("#adminPanel").querySelector('button[type="submit"]');
      if (submit && submit.disabled) return;
      if (submit) submit.disabled = true;
      S.loginAdmin(user, pass).then(function (result) {
        if (submit) submit.disabled = false;
        if (!result.ok) {
          errorNode($("#adminError"), result.message);
          $("#adminPass").setAttribute("aria-invalid", "true");
          return;
        }
        errorNode($("#adminError"), "");
        $("#adminPanel").reset();
        $("#adminPass").removeAttribute("aria-invalid");
        toast("Selamat datang, admin", "Workspace penuh sudah terbuka.", "success");
      });
    });

    $("#memberPanel").addEventListener("submit", function (event) {
      event.preventDefault();
      var handle = $("#memberHandle").value;
      var confirmed = $("#memberConfirm").checked;
      var submit = $("#memberPanel").querySelector('button[type="submit"]');
      if (submit && submit.disabled) return;
      if (submit) submit.disabled = true;
      S.loginMember(handle, confirmed).then(function (result) {
        if (submit) submit.disabled = false;
        if (!result.ok) {
          errorNode($("#memberError"), result.message);
          $("#memberHandle").setAttribute("aria-invalid", handle.trim().length < 2 ? "true" : "false");
          return;
        }
        errorNode($("#memberError"), "");
        $("#memberPanel").reset();
        $("#memberHandle").removeAttribute("aria-invalid");
        toast("Akses member aktif", "Koleksi livery dan password sudah terbuka.", "success");
      });
    });

    ["#adminUser", "#adminPass"].forEach(function (selector) {
      $(selector).addEventListener("input", function () {
        errorNode($("#adminError"), "");
      });
    });
    ["#memberHandle", "#memberConfirm"].forEach(function (selector) {
      $(selector).addEventListener("input", function () {
        errorNode($("#memberError"), "");
      });
    });
  }

  function showLogin() {
    UI.closeModal(true);
    currentView = null;
    var dash = $("#dashApp");
    var login = $("#loginShell");
    if (dash) {
      dash.hidden = true;
      dash.classList.remove("is-side-open");
    }
    if (login) login.hidden = false;
    var sidebar = $("#sidebar");
    if (sidebar) sidebar.classList.remove("is-open");
    var scrim = $("#sideScrim");
    if (scrim) scrim.hidden = true;
    var toggle = $("#dashMenu");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    UI.applyBranding();
    renderLoginTruck();
    selectLoginTab("admin");
  }

  function enterApp(session) {
    var login = $("#loginShell");
    var dash = $("#dashApp");
    if (login) login.hidden = true;
    if (dash) dash.hidden = false;
    if (!currentView || !allowed(session.role, currentView)) {
      currentView = VIEWS[session.role][0].id;
    }
    var hashView = {
      branding: "settings",
      livery: "liveries",
      liveries: "liveries",
      kru: "creators",
      creators: "creators",
      armada: "fleet",
      fleet: "fleet",
      collection: "collection",
      koleksi: "collection",
      guide: "guide",
      panduan: "guide",
      settings: "settings",
    }[window.location.hash.replace("#", "")];
    if (hashView && allowed(session.role, hashView)) {
      currentView = hashView;
    }
    UI.applyBranding();
    renderSidebar(session);
    mountShell();
    renderView();
  }

  function allowed(role, viewId) {
    return (VIEWS[role] || []).some(function (view) {
      return view.id === viewId;
    });
  }

  /* ---------------- sidebar ---------------- */

  function sideLink(view, activeId, counts) {
    var isActive = view.id === activeId;
    var count = view.count != null ? counts[view.count] : null;
    return (
      '<button class="side-link ' +
      (isActive ? "is-active" : "") +
      '" type="button" data-view="' +
      esc(view.id) +
      '"' +
      (isActive ? ' aria-current="page"' : "") +
      ">" +
      icon(view.icon, 17) +
      "<span>" +
      esc(view.label) +
      "</span>" +
      (count != null ? '<span class="nav-count">' + count + "</span>" : "") +
      "</button>"
    );
  }

  function renderSidebar(session) {
    var role = session.role;
    var isAdmin = role === "admin";
    var stats = S.stats();
    var counts = { liveries: stats.liveries, creators: stats.creators, trucks: stats.trucks };
    var list = VIEWS[role] || VIEWS.member;

    var profile = $("#sideProfile");
    profile.innerHTML = isAdmin
      ? '<span class="side-avatar" aria-hidden="true">A</span>' +
        '<div class="side-profile-copy"><strong>Admin RLE</strong>' +
        '<span><i class="role-dot"></i>Admin · akses penuh</span></div>'
      : '<span class="side-avatar" aria-hidden="true">' +
        esc(S.initials(session.name)) +
        "</span>" +
        '<div class="side-profile-copy"><strong>@' +
        esc(session.name) +
        "</strong>" +
        '<span><i class="role-dot"></i>Member · Discord terhubung</span></div>';

    var groups = [];
    list.forEach(function (view) {
      if (!groups.length || groups[groups.length - 1].label !== view.group) {
        groups.push({ label: view.group, items: [] });
      }
      groups[groups.length - 1].items.push(view);
    });

    $("#sideNav").innerHTML = groups
      .map(function (group) {
        return (
          '<div class="side-group"><p class="side-label">' +
          esc(group.label) +
          "</p>" +
          group.items
            .map(function (view) {
              return sideLink(view, currentView, counts);
            })
            .join("") +
          "</div>"
        );
      })
      .join("");

    var invite = S.state.branding.discordInvite;
    $("#sideFoot").innerHTML =
      '<div class="side-promo">' +
      '<div class="side-promo-head"><span class="side-promo-icon">' +
      icon(isAdmin ? "shield" : "discord", 15) +
      "</span><strong>" +
      (isAdmin ? "Kontrol penuh" : "Akses password") +
      "</strong></div>" +
      "<p>" +
      (isAdmin
        ? "Atur branding, password, dan kru dari satu workspace."
        : "Password livery dibagikan lewat server Discord RLE.") +
      "</p>" +
      '<button class="side-promo-btn" type="button" data-side-action="promo">' +
      (isAdmin ? "Buka pengaturan" : invite ? "Buka Discord" : "Cek komunitas") +
      "</button>" +
      "</div>" +
      '<button class="side-logout" type="button" data-logout>' +
      icon("logout", 15) +
      "<span>Keluar dari akun</span></button>" +
      '<p class="side-version">RLE workspace · v1</p>';
  }

  function closeMobileSidebar() {
    var sidebar = $("#sidebar");
    var scrim = $("#sideScrim");
    var toggle = $("#dashMenu");
    if (sidebar) sidebar.classList.remove("is-open");
    if (scrim) scrim.hidden = true;
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  function openMobileSidebar() {
    var sidebar = $("#sidebar");
    var scrim = $("#sideScrim");
    var toggle = $("#dashMenu");
    if (sidebar) sidebar.classList.add("is-open");
    if (scrim) scrim.hidden = false;
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }

  function mountShell() {
    if (shellMounted) return;
    shellMounted = true;

    var sidebar = $("#sidebar");
    var scrim = $("#sideScrim");
    var toggle = $("#dashMenu");
    var close = $("#sideClose");
    var collapse = $("#sideCollapse");
    var content = $("#dashContent");

    toggle.innerHTML = icon("menu", 19);
    close.innerHTML = icon("close", 17);
    collapse.innerHTML = icon("chevron-left", 14);

    try {
      if (window.localStorage.getItem(SIDE_KEY) === "1") sidebar.classList.add("is-collapsed");
    } catch (error) {
      /* preference is optional */
    }

    toggle.addEventListener("click", function () {
      if (sidebar.classList.contains("is-open")) closeMobileSidebar();
      else openMobileSidebar();
    });
    close.addEventListener("click", closeMobileSidebar);
    scrim.addEventListener("click", closeMobileSidebar);

    collapse.addEventListener("click", function () {
      var next = !sidebar.classList.contains("is-collapsed");
      sidebar.classList.toggle("is-collapsed", next);
      collapse.setAttribute("aria-expanded", next ? "false" : "true");
      collapse.setAttribute("aria-label", next ? "Buka sidebar" : "Ciutkan sidebar");
      try {
        window.localStorage.setItem(SIDE_KEY, next ? "1" : "0");
      } catch (error) {
        /* ignore */
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
        closeMobileSidebar();
        toggle.focus();
      }
    });

    $("#sideNav").addEventListener("click", function (event) {
      var link = event.target.closest("[data-view]");
      if (!link) return;
      setView(link.getAttribute("data-view"));
      closeMobileSidebar();
    });

    $("#sideFoot").addEventListener("click", function (event) {
      var logout = event.target.closest("[data-logout]");
      if (logout) {
        S.logout();
        toast("Kamu sudah keluar", "Sesi login sudah ditutup.", "info");
        return;
      }
      var action = event.target.closest("[data-side-action]");
      if (!action) return;
      var session = S.getSession();
      if (!session) return;
      if (session.role === "admin") {
        setView("settings");
      } else if (S.state.branding.discordInvite) {
        window.open(S.state.branding.discordInvite, "_blank", "noopener");
      } else {
        setView("community");
      }
      closeMobileSidebar();
    });

    content.addEventListener("click", handleContentAction);
  }

  function handleContentAction(event) {
    var trigger = event.target.closest("[data-act]");
    if (!trigger) return;
    var act = trigger.getAttribute("data-act");
    var id = trigger.getAttribute("data-id");
    if (act === "open-livery") openLiveryPreview(id, trigger.getAttribute("data-reveal") === "true");
    else if (act === "add-livery") openLiveryModal();
    else if (act === "edit-livery") openLiveryModal(id);
    else if (act === "password-livery") openPasswordModal(id);
    else if (act === "del-livery") confirmDeleteLivery(id);
    else if (act === "add-creator") openCreatorModal();
    else if (act === "edit-creator") openCreatorModal(id);
    else if (act === "del-creator") confirmDeleteCreator(id);
    else if (act === "fleet-filter") {
      liveryQuery = "";
      liveryTruck = id;
      setView("liveries");
    } else if (act === "go") setView(trigger.getAttribute("data-view"));
    else if (act === "reset-demo") confirmReset();
    else if (act === "upload-logo") {
      var input = $("#logoInput");
      if (input) input.click();
    } else if (act === "remove-logo") confirmRemoveLogo();
    else if (act === "community-info") openCommunityInfo();
  }

  /* ---------------- view shell ---------------- */

  function setView(viewId) {
    var session = S.getSession();
    if (!session) return;
    if (!allowed(session.role, viewId)) viewId = VIEWS[session.role][0].id;
    currentView = viewId;
    renderView();
    var content = $("#dashContent");
    if (content && window.scrollY > 140) {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }

  function renderView() {
    var session = S.getSession();
    if (!session) {
      showLogin();
      return;
    }
    var meta = (VIEWS[session.role] || []).find(function (view) {
      return view.id === currentView;
    });
    if (!meta) {
      currentView = VIEWS[session.role][0].id;
      meta = VIEWS[session.role][0];
    }
    setTop(meta);
    $all("#sideNav .side-link").forEach(function (link) {
      var active = link.getAttribute("data-view") === currentView;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    var content = $("#dashContent");
    viewSeq += 1;
    content.innerHTML =
      '<div class="view-enter" data-view-key="' + esc(currentView) + "-" + viewSeq + '">' +
      renderCurrentView(session) +
      "</div>";
    bindViewInputs(session);
  }

  function renderCurrentView(session) {
    if (session.role === "admin") {
      if (currentView === "liveries") return adminLiveriesView();
      if (currentView === "creators") return adminCreatorsView();
      if (currentView === "fleet") return adminFleetView();
      if (currentView === "settings") return adminSettingsView();
      return adminOverviewView();
    }
    if (currentView === "collection") return memberCollectionView();
    if (currentView === "guide") return memberGuideView();
    if (currentView === "community") return memberCommunityView();
    return memberOverviewView();
  }

  function refreshApp() {
    var session = S.getSession();
    if (!session) return;
    UI.applyBranding();
    renderSidebar(session);
    renderView();
  }

  function bindViewInputs(session) {
    var search = $("#liverySearch");
    if (search) {
      search.value = liveryQuery;
      search.addEventListener("input", function () {
        liveryQuery = search.value;
        paintLiveryTable();
      });
    }
    var truckFilter = $("#liveryTruckFilter");
    if (truckFilter) {
      truckFilter.value = liveryTruck;
      truckFilter.addEventListener("change", function () {
        liveryTruck = truckFilter.value;
        paintLiveryTable();
      });
    }
    var sort = $("#liverySort");
    if (sort) {
      sort.value = liverySort;
      sort.addEventListener("change", function () {
        liverySort = sort.value;
        paintLiveryTable();
      });
    }
    var creatorSearch = $("#creatorSearch");
    if (creatorSearch) {
      creatorSearch.value = creatorQuery;
      creatorSearch.addEventListener("input", function () {
        creatorQuery = creatorSearch.value;
        paintCreatorGrid();
      });
    }
    var memberSearch = $("#memberSearch");
    if (memberSearch) {
      memberSearch.value = memberQuery;
      memberSearch.addEventListener("input", function () {
        memberQuery = memberSearch.value;
        paintMemberGrid();
      });
    }
    var memberFilter = $("#memberTruckFilter");
    if (memberFilter) {
      memberFilter.value = memberTruck;
      memberFilter.addEventListener("change", function () {
        memberTruck = memberFilter.value;
        paintMemberGrid();
      });
    }
    var logoInput = $("#logoInput");
    if (logoInput) logoInput.addEventListener("change", handleLogoFile);
    var brandingForm = $("#brandingForm");
    if (brandingForm) brandingForm.addEventListener("submit", submitBranding);
    var adminPassForm = $("#adminPassForm");
    if (adminPassForm) adminPassForm.addEventListener("submit", submitAdminPassword);
    var resetSearch = $("#resetLiveryFilters");
    if (resetSearch) {
      resetSearch.addEventListener("click", function () {
        liveryQuery = "";
        liveryTruck = "";
        renderView();
      });
    }
    var resetMember = $("#resetMemberFilters");
    if (resetMember) {
      resetMember.addEventListener("click", function () {
        memberQuery = "";
        memberTruck = "";
        renderView();
      });
    }
  }

  /* ---------------- shared bits ---------------- */

  function pageHead(options) {
    return (
      '<div class="view-head"><div>' +
      '<p class="eyebrow">' +
      esc(options.eyebrow) +
      "</p>" +
      '<h2 class="view-title">' +
      esc(options.title) +
      (options.serif ? '<span class="serif">' + esc(options.serif) + "</span>" : "") +
      "</h2>" +
      (options.sub ? '<p class="view-sub">' + esc(options.sub) + "</p>" : "") +
      "</div>" +
      (options.actions ? '<div class="view-head-actions">' + options.actions + "</div>" : "") +
      "</div>"
    );
  }

  function metric(glyph, label, value, sub) {
    return (
      '<div class="metric"><span class="metric-icon">' +
      icon(glyph, 15) +
      "</span>" +
      '<div class="metric-copy"><span>' +
      esc(label) +
      '</span><strong class="metric-value">' +
      value +
      '</strong><span class="metric-sub">' +
      esc(sub) +
      "</span></div></div>"
    );
  }

  function activityIcon(type) {
    var map = { livery: "palette", creator: "users", password: "key", branding: "spark", system: "info" };
    return map[type] || "info";
  }

  function passwordTag(livery) {
    if (!livery.password) {
      return '<span class="tag tag-warning">' + icon("key", 11) + " Belum diatur</span>";
    }
    return '<span class="tag tag-success">' + icon("lock", 11) + " Password siap</span>";
  }

  /* ---------------- admin overview ---------------- */

  function adminOverviewView() {
    var session = S.getSession();
    var stats = S.stats();
    var list = S.sortedLiveries();
    var coverage = stats.liveries ? Math.round((stats.passwords / stats.liveries) * 100) : 0;
    var featured = list[0];
    var featuredTruck = featured ? S.getTruck(featured.truckId) : S.state.trucks[0];
    var missing = list.filter(function (livery) {
      return !livery.password;
    });
    var recent = list.slice(0, 4);
    var activity = S.state.activity.slice(0, 5);
    var crew = S.state.creators.slice(0, 6);

    var html =
      '<div class="welcome-card">' +
      '<div class="welcome-copy"><span class="tag">' +
      icon("shield", 11) +
      " Workspace admin</span>" +
      '<h2 class="welcome-title">Garasi rapi.<span class="serif">Armada siap jalan.</span></h2>' +
      "<p>Kelola " +
      stats.liveries +
      " livery, " +
      stats.creators +
      " kru, dan " +
      stats.trucks +
      " model truk. Semua perubahan langsung terlihat di halaman publik.</p>" +
      '<div class="welcome-progress"><div class="welcome-progress-meta"><span>Password livery siap</span><strong>' +
      stats.passwords +
      " / " +
      stats.liveries +
      '</strong></div><div class="progress-track"><span class="progress-fill" style="width:' +
      coverage +
      '%"></span></div></div></div>' +
      '<div class="welcome-art" aria-hidden="true"><span class="wa-ring"></span>' +
      '<span class="wa-slash wa-slash--1"></span><span class="wa-slash wa-slash--2"></span>' +
      '<span class="wa-slash wa-slash--3"></span>' +
      '<div class="wa-truck">' +
      (featuredTruck ? liveryArt(featuredTruck, featured) : "") +
      "</div></div></div>";

    html +=
      '<div class="metric-strip">' +
      metric("palette", "Total livery", stats.liveries, stats.liveries ? "Koleksi aktif" : "Belum ada livery") +
      metric("users", "Kru kreator", stats.creators, stats.creators ? "Punya akses kredit" : "Belum ada kru") +
      metric("truck", "Model truk", stats.trucks, "Siap dipasangi livery") +
      metric("key", "Password siap", stats.passwords, stats.missingPasswords ? stats.missingPasswords + " belum diatur" : "Semua livery siap") +
      "</div>";

    html +=
      '<div class="overview-grid">' +
      '<section class="panel panel--wide">' +
      '<div class="panel-head"><div><h3>Livery terbaru</h3><span class="panel-kicker">Empat entri terakhir di koleksi</span></div>' +
      '<button class="panel-link" type="button" data-act="go" data-view="liveries">Kelola semua</button></div>' +
      (recent.length
        ? recent
            .map(function (livery) {
              var truck = S.getTruck(livery.truckId);
              var creator = S.getCreator(livery.creatorId);
              return (
                '<button class="mini-row" type="button" data-act="open-livery" data-id="' +
                esc(livery.id) +
                '"><span class="mini-thumb">' +
                (truck ? liveryArt(truck, livery) : "") +
                '</span><span><span class="mini-name">' +
                esc(livery.name) +
                '</span><span class="mini-meta">' +
                esc(truck ? truck.full : "Truk dihapus") +
                " · " +
                esc(creator ? creator.name : "RLE Studio") +
                '</span></span><span class="tag ' +
                (livery.password ? "tag-success" : "tag-warning") +
                '">' +
                (livery.password ? "Siap" : "Belum") +
                "</span></button>"
              );
            })
            .join("")
        : '<div class="table-empty"><strong>Koleksi masih kosong</strong><p>Tambahkan livery pertama untuk mulai mengisi garasi.</p></div>') +
      "</section>" +
      '<section class="panel panel--narrow panel--health">' +
      '<div class="panel-head"><div><h3>Kesehatan password</h3><span class="panel-kicker">' +
      stats.passwords +
      " dari " +
      stats.liveries +
      " livery sudah punya password</span></div></div>" +
      '<div class="health-meta"><span>Kelengkapan</span><strong>' +
      coverage +
      '%</strong></div><div class="health-bar"><span style="width:' +
      coverage +
      '%"></span></div>' +
      '<div class="health-list">' +
      (missing.length
        ? missing
            .slice(0, 3)
            .map(function (livery) {
              return (
                '<div class="health-row"><span>' +
                esc(livery.name) +
                '</span><button type="button" data-act="password-livery" data-id="' +
                esc(livery.id) +
                '">Atur</button></div>'
              );
            })
            .join("")
        : '<div class="health-ok">' +
          icon("shield", 14) +
          "<span>Semua livery sudah punya password. Aman dibagikan ke member.</span></div>") +
      "</div>" +
      '<p class="health-note">' +
      icon("lock", 13) +
      "<span>Password hanya dibuka lewat verifikasi Discord. Ubah atau hapus dari tabel livery kapan saja.</span></p>" +
      "</section>";

    html +=
      '<section class="panel">' +
      '<div class="panel-head"><div><h3>Aktivitas terakhir</h3><span class="panel-kicker">Perubahan terbaru di situs RLE</span></div></div>' +
      '<ul class="activity-list">' +
      (activity.length
        ? activity
            .map(function (item) {
              return (
                '<li><span class="activity-icon">' +
                icon(activityIcon(item.type), 13) +
                '</span><div><p class="activity-text">' +
                esc(item.text) +
                '</p><span class="activity-time">' +
                esc(S.timeAgo(item.at)) +
                "</span></div></li>"
              );
            })
            .join("")
        : '<li><div><p class="activity-text">Belum ada aktivitas tercatat.</p></div></li>') +
      "</ul></section>" +
      '<section class="panel">' +
      '<div class="panel-head"><div><h3>Kru RLE</h3><span class="panel-kicker">' +
      stats.creators +
      ' kreator terdaftar</span></div><button class="panel-link" type="button" data-act="go" data-view="creators">Atur kru</button></div>' +
      '<div class="crew-mini">' +
      (crew.length
        ? crew
            .map(function (creator) {
              return (
                '<span class="crew-mini-item"><span class="crew-mini-avatar">' +
                esc(S.initials(creator.name)) +
                '</span><span class="crew-mini-copy"><strong>' +
                esc(creator.name) +
                "</strong><span>@" +
                esc(creator.handle) +
                "</span></span></span>"
              );
            })
            .join("")
        : '<span class="crew-mini-item"><span class="crew-mini-copy"><strong>Belum ada kru</strong><span>Tambahkan kreator pertama</span></span></span>') +
      "</div>" +
      '<div class="quick-actions">' +
      '<button type="button" data-act="add-livery">' +
      icon("plus", 12) +
      " Livery baru</button>" +
      '<button type="button" data-act="add-creator">' +
      icon("users", 12) +
      " Tambah kru</button>" +
      '<button type="button" data-act="go" data-view="settings">' +
      icon("image", 12) +
      " Ganti logo</button>" +
      "</div></section></div>";

    return html;
  }

  /* ---------------- admin liveries ---------------- */

  function filteredLiveries() {
    var query = liveryQuery.trim().toLowerCase();
    var list = S.sortedLiveries().filter(function (livery) {
      if (liveryTruck && livery.truckId !== liveryTruck) return false;
      if (!query) return true;
      var truck = S.getTruck(livery.truckId);
      var creator = S.getCreator(livery.creatorId);
      var haystack = [
        livery.name,
        livery.note,
        truck ? truck.full : "",
        creator ? creator.name : "",
        creator ? creator.handle : "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.indexOf(query) !== -1;
    });
    if (liverySort === "name") {
      list.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });
    } else if (liverySort === "truck") {
      list.sort(function (a, b) {
        var ta = S.getTruck(a.truckId);
        var tb = S.getTruck(b.truckId);
        return (ta ? ta.full : "").localeCompare(tb ? tb.full : "");
      });
    } else if (liverySort === "old") {
      list.reverse();
    }
    return list;
  }

  function adminLiveriesView() {
    var trucks = S.state.trucks
      .map(function (truck) {
        return '<option value="' + esc(truck.id) + '">' + esc(truck.full) + "</option>";
      })
      .join("");

    return (
      pageHead({
        eyebrow: "Koleksi livery",
        title: "Livery",
        serif: "yang dijual di jalan.",
        sub: "Tambah, ubah, dan hapus livery. Unggah gambar pola dan preview hasil akhir untuk setiap entri.",
        actions:
          '<button class="btn btn-outline btn-sm" type="button" data-act="go" data-view="fleet">' +
          icon("truck", 14) +
          " Lihat armada</button>" +
          '<button class="btn btn-primary btn-sm" type="button" data-act="add-livery">' +
          icon("plus", 14) +
          " Livery baru</button>",
      }) +
      '<div class="toolbar">' +
      '<div class="search-box">' +
      icon("search", 15) +
      '<label class="sr-only" for="liverySearch">Cari livery</label>' +
      '<input class="input" id="liverySearch" type="search" placeholder="Cari nama, truk, atau kreator…" autocomplete="off">' +
      "</div>" +
      '<label class="sr-only" for="liveryTruckFilter">Filter truk</label>' +
      '<select class="select" id="liveryTruckFilter"><option value="">Semua truk</option>' +
      trucks +
      "</select>" +
      '<label class="sr-only" for="liverySort">Urutkan</label>' +
      '<select class="select" id="liverySort">' +
      '<option value="new">Terbaru</option>' +
      '<option value="old">Terlama</option>' +
      '<option value="name">Nama A–Z</option>' +
      '<option value="truck">Model truk</option>' +
      "</select>" +
      '<span class="result-count" id="liveryResultCount">' +
      filteredLiveries().length +
      " livery</span>" +
      "</div>" +
      '<div id="liveryTableWrap">' +
      liveryTableMarkup() +
      "</div>"
    );
  }

  function liveryTableMarkup() {
    var list = filteredLiveries();
    var start = list.length;

    var table =
      '<div class="table-card">' +
      "<table class=\"data-table\"><thead><tr>" +
      "<th>Livery</th><th>Truk</th><th>Kreator</th><th>Password</th><th>Tanggal</th>" +
      '<th style="text-align:right">Aksi</th>' +
      "</tr></thead><tbody>" +
      list
        .map(function (livery) {
          var truck = S.getTruck(livery.truckId);
          var creator = S.getCreator(livery.creatorId);
          return (
            "<tr>" +
            '<td class="cell-livery" data-label="Livery"><div class="livery-cell">' +
            '<span class="table-thumb">' +
            (truck ? liveryArt(truck, livery) : "") +
            "</span>" +
            '<span class="cell-name"><strong>' +
            esc(livery.name) +
            "</strong><span>" +
            esc(livery.note || "Tanpa catatan") +
            "</span></span></div></td>" +
            '<td data-label="Truk"><span class="truck-cell">' +
            esc(truck ? truck.full : "Truk dihapus") +
            "</span></td>" +
            '<td data-label="Kreator"><span class="creator-cell"><span class="mini-avatar">' +
            esc(S.initials(creator ? creator.name : "RLE")) +
            "</span>" +
            esc(creator ? creator.name : "RLE Studio") +
            "</span></td>" +
            '<td data-label="Password"><span class="pw-state ' +
            (livery.password ? "is-set" : "is-missing") +
            '">' +
            (livery.password ? "Siap" : "Belum diatur") +
            "</span></td>" +
            '<td data-label="Tanggal"><span class="truck-cell">' +
            esc(S.formatDate(livery.createdAt)) +
            "</span></td>" +
            '<td class="cell-actions" data-label="Aksi"><div class="row-actions">' +
            '<button class="row-action" type="button" title="Pratinjau livery" aria-label="Pratinjau ' +
            esc(livery.name) +
            '" data-act="open-livery" data-id="' +
            esc(livery.id) +
            '">' +
            icon("eye", 13) +
            "</button>" +
            '<button class="row-action" type="button" title="Atur password" aria-label="Atur password ' +
            esc(livery.name) +
            '" data-act="password-livery" data-id="' +
            esc(livery.id) +
            '">' +
            icon("key", 13) +
            "</button>" +
            '<button class="row-action" type="button" title="Edit livery" aria-label="Edit ' +
            esc(livery.name) +
            '" data-act="edit-livery" data-id="' +
            esc(livery.id) +
            '">' +
            icon("pencil", 13) +
            "</button>" +
            '<button class="row-action is-danger" type="button" title="Hapus livery" aria-label="Hapus ' +
            esc(livery.name) +
            '" data-act="del-livery" data-id="' +
            esc(livery.id) +
            '">' +
            icon("trash", 13) +
            "</button>" +
            "</div></td></tr>"
          );
        })
        .join("") +
      "</tbody></table>";

    if (!start) {
      var filtered = Boolean(liveryQuery || liveryTruck);
      table =
        '<div class="table-card"><div class="table-empty">' +
        "<strong>" +
        (filtered ? "Tidak ada livery yang cocok" : "Belum ada livery") +
        "</strong>" +
        "<p>" +
        (filtered
          ? "Ubah kata kunci atau filter truk untuk menemukan livery lain."
          : "Tambahkan livery pertama, lalu atur password agar bisa dibagikan ke member.") +
        "</p>" +
        (filtered
          ? '<button class="btn btn-outline btn-sm" type="button" id="resetLiveryFilters">Reset filter</button>'
          : '<button class="btn btn-primary btn-sm" type="button" data-act="add-livery">Tambah livery</button>') +
        "</div></div>";
    }

    return table;
  }

  function paintLiveryTable() {
    var wrap = $("#liveryTableWrap");
    if (!wrap) return;
    wrap.innerHTML = liveryTableMarkup();
    var count = $("#liveryResultCount");
    if (count) count.textContent = filteredLiveries().length + " livery";
    var reset = $("#resetLiveryFilters");
    if (reset) {
      reset.addEventListener("click", function () {
        liveryQuery = "";
        liveryTruck = "";
        renderView();
      });
    }
  }

  function truckOptions(selected) {
    return S.state.trucks
      .map(function (truck) {
        return (
          '<option value="' +
          esc(truck.id) +
          '"' +
          (truck.id === selected ? " selected" : "") +
          ">" +
          esc(truck.full) +
          "</option>"
        );
      })
      .join("");
  }

  function creatorOptions(selected) {
    return S.state.creators
      .map(function (creator) {
        return (
          '<option value="' +
          esc(creator.id) +
          '"' +
          (creator.id === selected ? " selected" : "") +
          ">" +
          esc(creator.name + " · @" + creator.handle) +
          "</option>"
        );
      })
      .join("");
  }

  function openLiveryModal(id) {
    if (!S.state.creators.length) {
      toast("Tambah kru dulu", "Livery harus punya kreator. Tambahkan satu kru sebelum membuat livery.", "error");
      openCreatorModal();
      return;
    }

    var editing = id ? S.getLivery(id) : null;
    var draft = editing || {
      name: "",
      truckId: S.state.trucks[0] ? S.state.trucks[0].id : "",
      creatorId: S.state.creators[0].id,
      note: "",
      patternImage: "",
      previewImage: "",
    };
    var images = {
      pattern: (editing && editing.patternImage) || "",
      preview: (editing && editing.previewImage) || "",
    };

    var body =
      '<form id="liveryForm" class="editor-grid" novalidate>' +
      "<div>" +
      '<div class="field"><label class="label" for="lvName">Nama livery</label>' +
      '<input class="input" id="lvName" name="name" type="text" value="' +
      esc(draft.name) +
      '" placeholder="Contoh: Violet Surge" required data-autofocus></div>' +
      '<div class="field"><label class="label" for="lvTruck">Model truk</label>' +
      '<select class="select" id="lvTruck">' +
      truckOptions(draft.truckId) +
      "</select></div>" +
      '<div class="field"><label class="label" for="lvCreator">Kreator</label>' +
      '<select class="select" id="lvCreator">' +
      creatorOptions(draft.creatorId) +
      "</select></div>" +
      '<div class="field"><span class="label">Gambar pola livery</span>' +
      '<div class="upload-file">' +
      '<span class="upload-thumb" id="lvPatternThumb">' +
      '<img id="lvPatternThumbImg" alt="" hidden>' +
      '<span id="lvPatternThumbEmpty">' +
      icon("image", 18) +
      "</span></span>" +
      '<span class="upload-copy"><strong id="lvPatternName">Belum ada gambar pola</strong>' +
      "<span>PNG, JPG, atau WebP. Maks 4 MB.</span></span>" +
      '<button class="btn btn-outline btn-sm" type="button" data-upload-pick="pattern" id="lvPatternPick">' +
      icon("upload", 13) +
      " Pilih</button>" +
      '<button class="btn btn-ghost btn-sm" type="button" data-upload-clear="pattern" id="lvPatternClear" hidden>Hapus</button>' +
      "</div>" +
      '<input type="file" id="lvPatternFile" accept="image/png,image/jpeg,image/webp" hidden>' +
      '<p class="field-note">Wajib untuk livery baru. Gambar pola tampil di tab Skema saat member membuka detail livery.</p></div>' +
      '<div class="field"><label class="label" for="lvPassword">Password livery</label>' +
      '<input class="input" id="lvPassword" type="text" autocomplete="off" value="" placeholder="' +
      (editing ? "Sudah diatur. Isi untuk mengganti." : "Opsional, bisa diatur nanti") +
      '"><p class="field-note">' +
      (editing
        ? "Kosongkan jika password tidak berubah."
        : "Bisa dikosongkan dan diatur kemudian lewat tombol kunci.") +
      "</p></div>" +
      '<div class="field"><label class="label" for="lvNote">Catatan</label>' +
      '<textarea class="textarea" id="lvNote" placeholder="Deskripsi singkat, rute, atau cerita di balik livery">' +
      esc(draft.note || "") +
      "</textarea></div>" +
      '<div class="form-error editor-error" id="lvError" role="alert">' +
      icon("alert", 15) +
      "<span></span></div>" +
      "</div>" +
      '<div class="editor-preview">' +
      '<div class="editor-media" id="lvPreviewFrame">' +
      '<img id="lvPreviewImage" alt="" hidden>' +
      '<div class="editor-media-empty" id="lvPreviewEmpty">' +
      '<span class="editor-media-icon">' +
      icon("image", 26) +
      "</span><strong>Upload preview livery</strong>" +
      "<span>Gambar hasil livery di truk. Tampil di kartu dan detail livery.</span>" +
      '<button class="btn btn-primary btn-sm" type="button" data-upload-pick="preview">' +
      icon("upload", 13) +
      " Pilih gambar</button></div>" +
      '<div class="editor-media-tools" id="lvPreviewTools" hidden>' +
      '<button class="btn btn-outline btn-sm" type="button" data-upload-pick="preview">Ganti gambar</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-upload-clear="preview">Hapus</button></div>' +
      "</div>" +
      '<div class="editor-preview-meta"><span>Preview livery</span><strong id="lvPreviewName">' +
      esc(draft.name || "Livery baru") +
      "</strong></div>" +
      '<p class="field-note" id="lvPreviewTruck">' +
      esc((S.getTruck(draft.truckId) || {}).full || "Pilih truk") +
      "</p>" +
      '<p class="field-note">Wajib untuk livery baru. Tanpa gambar preview, situs menampilkan foto unit asli dari game.</p>' +
      '<input type="file" id="lvPreviewFile" accept="image/png,image/jpeg,image/webp" hidden>' +
      "</div>" +
      "</form>";

    UI.openModal({
      title: editing ? "Edit livery" : "Livery baru",
      subtitle: editing ? esc(editing.name) : "Isi detail, lihat pratinjau, lalu simpan.",
      size: "wide",
      body: body,
      footer:
        '<button class="btn btn-outline" type="button" data-close-modal>Batal</button>' +
        '<button class="btn btn-primary" type="submit" form="liveryForm">' +
        icon("save", 15) +
        " Simpan livery</button>",
      onOpen: function (panel) {
        var form = panel.querySelector("#liveryForm");
        var nameNode = panel.querySelector("#lvPreviewName");
        var truckNode = panel.querySelector("#lvPreviewTruck");
        var errorBox = panel.querySelector("#lvError");
        var patternThumbImg = panel.querySelector("#lvPatternThumbImg");
        var patternThumbEmpty = panel.querySelector("#lvPatternThumbEmpty");
        var patternName = panel.querySelector("#lvPatternName");
        var patternPick = panel.querySelector("#lvPatternPick");
        var patternClear = panel.querySelector("#lvPatternClear");
        var previewImg = panel.querySelector("#lvPreviewImage");
        var previewEmpty = panel.querySelector("#lvPreviewEmpty");
        var previewTools = panel.querySelector("#lvPreviewTools");

        function draftFromForm() {
          return {
            name: form.querySelector("#lvName").value,
            truckId: form.querySelector("#lvTruck").value,
            creatorId: form.querySelector("#lvCreator").value,
            patternImage: images.pattern,
            previewImage: images.preview,
            note: form.querySelector("#lvNote").value,
          };
        }

        function paintImages() {
          var truck = S.getTruck(form.querySelector("#lvTruck").value);
          nameNode.textContent = form.querySelector("#lvName").value.trim() || "Livery baru";
          truckNode.textContent = truck ? truck.full : "Pilih truk";

          if (images.pattern) {
            patternThumbImg.src = images.pattern;
            patternThumbImg.hidden = false;
          } else {
            patternThumbImg.removeAttribute("src");
            patternThumbImg.hidden = true;
          }
          patternThumbEmpty.hidden = Boolean(images.pattern);
          patternName.textContent = images.pattern ? "Gambar pola siap" : "Belum ada gambar pola";
          patternPick.innerHTML = icon("upload", 13) + (images.pattern ? " Ganti" : " Pilih");
          patternClear.hidden = !images.pattern;

          if (images.preview) {
            previewImg.src = images.preview;
            previewImg.hidden = false;
          } else {
            previewImg.removeAttribute("src");
            previewImg.hidden = true;
          }
          previewEmpty.hidden = Boolean(images.preview);
          previewTools.hidden = !images.preview;
        }

        function handleImageFile(kind, input) {
          var file = input.files && input.files[0];
          if (!file) return;
          var pickButtons = panel.querySelectorAll("[data-upload-pick]");
          pickButtons.forEach(function (button) {
            button.disabled = true;
          });
          readLiveryImage(file, { maxSide: kind === "pattern" ? 1100 : 1280 })
            .then(
              function (data) {
                images[kind] = data;
                errorNode(errorBox, "");
                paintImages();
                toast(
                  kind === "pattern" ? "Gambar pola diunggah" : "Preview diunggah",
                  "Gambar siap dipakai. Simpan livery untuk menerapkannya.",
                  "success"
                );
              },
              function (error) {
                toast("Gambar gagal", error.message, "error");
              }
            )
            .then(function () {
              pickButtons.forEach(function (button) {
                button.disabled = false;
              });
              patternPick.innerHTML = icon("upload", 13) + (images.pattern ? " Ganti" : " Pilih");
              input.value = "";
            });
        }

        form.addEventListener("input", function () {
          errorNode(errorBox, "");
          paintImages();
        });
        form.addEventListener("change", paintImages);

        panel.addEventListener("click", function (event) {
          var pick = event.target.closest("[data-upload-pick]");
          if (pick) {
            var target =
              pick.getAttribute("data-upload-pick") === "pattern"
                ? panel.querySelector("#lvPatternFile")
                : panel.querySelector("#lvPreviewFile");
            if (target) target.click();
            return;
          }
          var clear = event.target.closest("[data-upload-clear]");
          if (clear) {
            images[clear.getAttribute("data-upload-clear")] = "";
            paintImages();
          }
        });

        panel.querySelector("#lvPatternFile").addEventListener("change", function () {
          handleImageFile("pattern", this);
        });
        panel.querySelector("#lvPreviewFile").addEventListener("change", function () {
          handleImageFile("preview", this);
        });

        form.addEventListener("submit", function (event) {
          event.preventDefault();
          if (!editing && !images.pattern) {
            errorNode(errorBox, "Unggah gambar pola livery dulu.");
            return;
          }
          if (!editing && !images.preview) {
            errorNode(errorBox, "Unggah gambar preview livery dulu.");
            return;
          }
          var payload = draftFromForm();
          var password = form.querySelector("#lvPassword").value.trim();
          if (!editing) payload.password = password;
          var saveButton = panel.querySelector('button[type="submit"][form="liveryForm"]');
          if (saveButton && saveButton.disabled) return;
          if (saveButton) saveButton.disabled = true;
          errorNode(errorBox, "");

          function finishSave() {
            UI.closeModal();
            toast(
              editing ? "Livery diperbarui" : "Livery ditambahkan",
              payload.name + " tersimpan di koleksi RLE.",
              "success"
            );
          }

          function fail(message) {
            if (saveButton) saveButton.disabled = false;
            errorNode(errorBox, message);
          }

          var task = editing ? S.updateLivery(editing.id, payload) : S.addLivery(payload);
          task.then(function (result) {
            if (!result.ok) {
              fail(result.message);
              return;
            }
            var savedId = editing ? editing.id : result.livery ? result.livery.id : result.id;
            if (!editing || !password) {
              finishSave();
              return;
            }
            S.setLiveryPassword(savedId, password).then(function (pwResult) {
              if (!pwResult.ok) {
                fail("Livery tersimpan, tetapi password gagal disimpan: " + pwResult.message);
                return;
              }
              finishSave();
            });
          });
        });

        paintImages();
      },
    });
  }

  function confirmDeleteLivery(id) {
    var livery = S.getLivery(id);
    if (!livery) return;
    UI.confirm({
      title: "Hapus livery?",
      message: livery.name,
      detail: "Livery dan passwordnya akan dihapus dari koleksi. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Hapus livery",
      tone: "danger",
      onConfirm: function () {
        S.deleteLivery(id).then(function (result) {
          if (result.ok) toast("Livery dihapus", livery.name + " keluar dari koleksi.", "success");
          else toast("Gagal menghapus", result.message, "error");
        });
      },
    });
  }

  /* ---------------- password + preview modals ---------------- */

  function openPasswordModal(id) {
    var livery = S.getLivery(id);
    if (!livery) return;
    var has = Boolean(livery.password);

    var body =
      '<div class="pw-editor">' +
      "<p>Atur password untuk <strong>" +
      esc(livery.name) +
      "</strong>. Password ini dipakai member setelah verifikasi Discord.</p>" +
      '<div class="pw-current"><span>Password saat ini</span><strong>' +
      (has ? esc(livery.password) : "Belum diatur") +
      "</strong></div>" +
      '<form id="pwForm" novalidate>' +
      '<div class="field"><label class="label" for="pwInput">Password baru</label>' +
      '<div class="pw-field-wrap"><input class="input" id="pwInput" type="text" autocomplete="off" placeholder="Minimal 4 karakter" data-autofocus></div>' +
      '<p class="field-note">Pola yang mudah dibaca kru, misalnya RLE-SURGE-01.</p></div>' +
      '<div class="pw-tools">' +
      '<button class="btn btn-outline btn-sm" type="button" data-gen>Buat otomatis</button>' +
      '<button class="btn btn-outline btn-sm" type="button" data-copy-current' +
      (has ? "" : " disabled") +
      ">Salin saat ini</button>" +
      (has ? '<button class="btn btn-danger btn-sm" type="button" data-clear>Hapus password</button>' : "") +
      "</div>" +
      '<div class="form-error" id="pwError" role="alert">' +
      icon("alert", 15) +
      "<span></span></div></form></div>";

    UI.openModal({
      title: "Password livery",
      subtitle: esc(livery.name),
      size: "mid",
      body: body,
      footer:
        '<button class="btn btn-outline" type="button" data-close-modal>Batal</button>' +
        '<button class="btn btn-primary" type="submit" form="pwForm">' +
        icon("save", 15) +
        " Simpan password</button>",
      onOpen: function (panel) {
        var form = panel.querySelector("#pwForm");
        var input = panel.querySelector("#pwInput");
        var errorBox = panel.querySelector("#pwError");

        panel.querySelector("[data-gen]").addEventListener("click", function () {
          input.value = randomPassword();
          input.focus();
          errorNode(errorBox, "");
        });

        var copyButton = panel.querySelector("[data-copy-current]");
        copyButton.addEventListener("click", function () {
          if (!livery.password) return;
          S.copyText(livery.password)
            .then(function () {
              toast("Password disalin", livery.name + " siap dipasang.", "success");
            })
            .catch(function () {
              toast("Gagal menyalin", "Salin password secara manual.", "error");
            });
        });

        var clearButton = panel.querySelector("[data-clear]");
        if (clearButton) {
          clearButton.addEventListener("click", function () {
            UI.confirm({
              title: "Hapus password?",
              message: livery.name,
              detail: "Member tidak bisa lagi membuka password ini sampai admin mengaturnya kembali.",
              confirmLabel: "Hapus password",
              tone: "danger",
              onConfirm: function () {
                S.setLiveryPassword(livery.id, "").then(function (result) {
                  if (result.ok) toast("Password dihapus", "Livery " + livery.name + " kembali terkunci.", "success");
                  else toast("Gagal menghapus password", result.message, "error");
                });
              },
            });
          });
        }

        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var value = input.value.trim();
          if (!value) {
            errorNode(errorBox, "Isi password baru atau pakai tombol hapus password.");
            return;
          }
          if (value.length < 4) {
            errorNode(errorBox, "Password minimal 4 karakter.");
            return;
          }
          var saveButton = panel.querySelector('button[type="submit"][form="pwForm"]');
          if (saveButton && saveButton.disabled) return;
          if (saveButton) saveButton.disabled = true;
          errorNode(errorBox, "");
          S.setLiveryPassword(livery.id, value).then(function (result) {
            if (saveButton) saveButton.disabled = false;
            if (!result.ok) {
              errorNode(errorBox, result.message);
              return;
            }
            UI.closeModal();
            toast("Password tersimpan", "Password " + livery.name + " siap dibagikan ke member.", "success");
          });
        });
      },
    });
  }

  function openLiveryPreview(id, reveal) {
    var livery = S.getLivery(id);
    if (!livery) {
      toast("Livery tidak ditemukan", "Mungkin sudah dihapus admin.", "error");
      return;
    }
    var session = S.getSession();
    var isAdmin = S.isAdmin(session);
    var truck = S.getTruck(livery.truckId) || S.state.trucks[0];
    var creator = S.getCreator(livery.creatorId);
    var selectedTruckId = truck ? truck.id : "";
    var shown = Boolean(reveal) && Boolean(livery.password);
    var previewMode = "photo";
    var hasPattern = Boolean(livery.patternImage || livery.pattern);
    var hasPreview = Boolean(livery.previewImage);

    function previewMedia(targetTruck, mode) {
      if (!targetTruck) return "";
      if (mode === "schematic") {
        if (livery.patternImage) {
          return T.patternArt(livery, { eager: true });
        }
        if (livery.pattern) {
          return T.build(targetTruck, livery, {
            creatorHandle: creator ? creator.handle : "",
          });
        }
        return "";
      }
      if (hasPreview) {
        return T.preview(livery, targetTruck, { eager: true });
      }
      return T.photo(targetTruck, livery, {
        tag: true,
        eager: true,
        alt: "Foto unit " + targetTruck.full + " untuk livery " + livery.name,
      });
    }

    function modeLabel(mode) {
      if (mode === "schematic") {
        return livery.patternImage ? "gambar pola" : "skema livery";
      }
      return hasPreview ? "preview livery" : "foto unit";
    }

    function passwordMarkup() {
      if (!livery.password) {
        return (
          '<div class="password-box is-empty"><div class="password-box-head">' +
          icon("key", 16) +
          "<strong>Password belum dirilis</strong></div>" +
          "<p>Admin belum menetapkan password untuk livery ini. Coba lagi setelah ada pembaruan.</p></div>"
        );
      }
      return (
        '<div class="password-box is-open"><div class="password-box-head">' +
        icon("unlock", 16) +
        "<strong>Akses password</strong>" +
        '<span class="tag tag-success">' +
        icon("shield", 11) +
        " " +
        (isAdmin ? "Admin" : "Member") +
        "</span></div>" +
        '<div class="password-value" data-pw-value>' +
        (shown ? esc(livery.password) : S.maskPassword()) +
        "</div>" +
        '<div class="password-actions">' +
        '<button class="btn btn-outline btn-sm" type="button" data-pw-reveal aria-pressed="' +
        (shown ? "true" : "false") +
        '">' +
        icon(shown ? "eye-off" : "eye", 14) +
        " " +
        (shown ? "Sembunyikan" : "Tampilkan") +
        "</button>" +
        '<button class="btn btn-primary btn-sm" type="button" data-pw-copy>' +
        icon("copy", 14) +
        " Salin password</button>" +
        "</div>" +
        '<p class="password-note">Jangan bagikan password di luar kru RLE. Kredit pembuat wajib tetap ada.</p></div>'
      );
    }

    function chipsMarkup() {
      return S.state.trucks
        .map(function (item) {
          return (
            '<button class="truck-chip ' +
            (item.id === selectedTruckId ? "is-active" : "") +
            '" type="button" data-preview-truck="' +
            esc(item.id) +
            '" aria-pressed="' +
            (item.id === selectedTruckId ? "true" : "false") +
            '">' +
            esc(item.brand + " " + item.model) +
            "</button>"
          );
        })
        .join("");
    }

    var showTruckChips = !hasPreview && !livery.patternImage;
    var body =
      '<div class="showcase"><div class="showcase-left">' +
      '<div class="showcase-preview" id="previewFrame">' +
      '<div class="showcase-preview-top"><span class="tag tag-accent">' +
      icon("truck", 12) +
      ' <span id="previewBrand">' +
      esc(truck ? truck.brand : "RLE") +
      '</span></span><div class="preview-modes" role="group" aria-label="Mode pratinjau">' +
      '<button class="preview-mode is-active" type="button" data-preview-mode="photo" aria-pressed="true">' +
      (hasPreview ? "Hasil" : "Foto") +
      "</button>" +
      (hasPattern
        ? '<button class="preview-mode" type="button" data-preview-mode="schematic" aria-pressed="false">Skema</button>'
        : "") +
      "</div></div>" +
      '<div class="showcase-truck" id="previewTruck">' +
      previewMedia(truck, previewMode) +
      '</div><p class="showcase-caption"><span id="previewTruckName">' +
      esc(truck ? truck.full : "") +
      "</span><span>" +
      esc(livery.name + " · " + modeLabel(previewMode)) +
      "</span></p></div>" +
      (showTruckChips
        ? '<p class="modal-subhead showcase-subhead">Coba di model lain</p>' +
          '<div class="truck-chips">' +
          chipsMarkup() +
          "</div>"
        : "") +
      "</div>" +
      '<div class="showcase-details">' +
      '<div class="showcase-meta"><span class="tag">' +
      icon("clock", 12) +
      " " +
      esc(S.formatDate(livery.createdAt)) +
      "</span>" +
      (hasPattern
        ? '<span class="tag">' +
          icon("image", 12) +
          " " +
          esc(livery.patternImage ? "Gambar pola" : "Skema " + patternLabel(livery.pattern)) +
          "</span>"
        : "") +
      "</div>" +
      '<p class="showcase-note">' +
      esc(livery.note || "Livery RLE siap dipasang di model truk yang tersedia.") +
      "</p>" +
      '<div class="creator-card"><span class="creator-avatar">' +
      esc(S.initials(creator ? creator.name : "RLE")) +
      '</span><div><span class="creator-label">Dibuat oleh</span><strong>' +
      esc(creator ? creator.name : "RLE Studio") +
      '</strong><span class="creator-handle">@' +
      esc(creator ? creator.handle : "rle") +
      " · " +
      esc(creator ? creator.role : "Studio") +
      "</span></div></div>" +
      '<div id="previewPassword">' +
      passwordMarkup() +
      "</div>" +
      '<p class="showcase-footnote">' +
      (isAdmin
        ? "Admin bisa mengganti password atau mengedit livery dari sini."
        : "Password hanya untuk kru RLE. Jangan diunggah ulang ke tempat lain.") +
      "</p></div></div>";

    var footer = isAdmin
      ? '<button class="btn btn-outline" type="button" data-close-modal>Tutup</button>' +
        '<button class="btn btn-outline" type="button" data-preview-edit>' +
        icon("pencil", 14) +
        " Edit livery</button>" +
        '<button class="btn btn-primary" type="button" data-preview-password>' +
        icon("key", 14) +
        " Atur password</button>"
      : '<button class="btn btn-outline" type="button" data-close-modal>Tutup</button>' +
        (livery.password
          ? '<button class="btn btn-primary" type="button" data-preview-copy>' +
            icon("copy", 14) +
            " Salin password</button>"
          : '<button class="btn btn-primary" type="button" data-close-modal>Mengerti</button>');

    UI.openModal({
      title: esc(livery.name),
      subtitle: esc(truck ? truck.full : "Armada RLE"),
      size: "wide",
      body: body,
      footer: footer,
      onOpen: function (panel) {
        var passwordBox = panel.querySelector("#previewPassword");
        var subtitle = panel.querySelector(".modal-head p");

        function bindPassword() {
          var revealButton = passwordBox.querySelector("[data-pw-reveal]");
          if (revealButton) {
            revealButton.addEventListener("click", function () {
              shown = !shown;
              passwordBox.innerHTML = passwordMarkup();
              bindPassword();
            });
          }
          var copyButton = passwordBox.querySelector("[data-pw-copy]");
          if (copyButton) {
            copyButton.addEventListener("click", copyLiveryPassword);
          }
        }

        function copyLiveryPassword() {
          if (!livery.password) return;
          S.copyText(livery.password)
            .then(function () {
              toast("Password disalin", livery.name + " siap dipasang.", "success");
            })
            .catch(function () {
              toast("Gagal menyalin", "Salin password secara manual dari kotak password.", "error");
            });
        }

        function paintTruck() {
          var nextTruck = S.getTruck(selectedTruckId);
          if (!nextTruck) return;
          var media = panel.querySelector("#previewTruck");
          media.innerHTML = previewMedia(nextTruck, previewMode);
          panel.querySelector("#previewBrand").textContent = nextTruck.brand;
          panel.querySelector("#previewTruckName").textContent = nextTruck.full;
          var caption = panel.querySelector(".showcase-caption span:last-child");
          if (caption) caption.textContent = livery.name + " · " + modeLabel(previewMode);
          panel.querySelectorAll("[data-preview-mode]").forEach(function (button) {
            var active = button.getAttribute("data-preview-mode") === previewMode;
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", active ? "true" : "false");
          });
          if (subtitle) subtitle.textContent = nextTruck.full;
          panel.querySelectorAll("[data-preview-truck]").forEach(function (chip) {
            var active = chip.getAttribute("data-preview-truck") === selectedTruckId;
            chip.classList.toggle("is-active", active);
            chip.setAttribute("aria-pressed", active ? "true" : "false");
          });
        }

        bindPassword();

        panel.addEventListener("click", function (event) {
          var chip = event.target.closest("[data-preview-truck]");
          if (chip) {
            selectedTruckId = chip.getAttribute("data-preview-truck");
            paintTruck();
            return;
          }
          var modeButton = event.target.closest("[data-preview-mode]");
          if (modeButton) {
            previewMode = modeButton.getAttribute("data-preview-mode");
            paintTruck();
          }
        });

        var editButton = panel.querySelector("[data-preview-edit]");
        if (editButton) {
          editButton.addEventListener("click", function () {
            UI.closeModal();
            openLiveryModal(livery.id);
          });
        }

        var passwordButton = panel.querySelector("[data-preview-password]");
        if (passwordButton) {
          passwordButton.addEventListener("click", function () {
            UI.closeModal();
            openPasswordModal(livery.id);
          });
        }

        var footerCopy = panel.querySelector("[data-preview-copy]");
        if (footerCopy) footerCopy.addEventListener("click", copyLiveryPassword);
      },
    });
  }

  function openCommunityInfo() {
    var invite = S.state.branding.discordInvite;
    var body =
      '<div class="join-flow"><div class="join-status"><span class="join-status-icon">' +
      icon("discord", 22) +
      "</span><div><strong>" +
      (invite ? "Undangan Discord aktif" : "Tautan undangan belum diatur") +
      "</strong><p>" +
      (invite
        ? "Server RLE sudah terhubung. Buka undangan untuk mengambil password livery."
        : "Admin RLE bisa memasang tautan undangan di Branding, bagian Identitas situs.") +
      "</p></div></div>" +
      '<p class="join-fineprint">Akses password tetap dibuka setelah verifikasi member. Jangan sebarkan tautan ke luar kru.</p></div>';

    UI.openModal({
      title: "Komunitas RLE",
      subtitle: "Server Discord dan akses password",
      size: "mid",
      body: body,
      footer:
        '<button class="btn btn-outline" type="button" data-close-modal>Tutup</button>' +
        (invite
          ? '<a class="btn btn-primary" href="' +
            esc(invite) +
            '" target="_blank" rel="noopener noreferrer">Buka Discord ' +
            icon("external", 14) +
            "</a>"
          : ""),
    });
  }

  /* ---------------- admin creators ---------------- */

  function filteredCreators() {
    var query = creatorQuery.trim().toLowerCase();
    return S.state.creators.filter(function (creator) {
      if (!query) return true;
      return (creator.name + " " + creator.handle + " " + creator.role).toLowerCase().indexOf(query) !== -1;
    });
  }

  function adminCreatorsView() {
    return (
      pageHead({
        eyebrow: "Kru kreator",
        title: "Kru",
        serif: "yang bikin livery hidup.",
        sub: "Tambah, ubah nama, atau hapus kreator. Kreator yang masih memegang livery tidak bisa dihapus sampai liverynya dipindahkan.",
        actions:
          '<button class="btn btn-outline btn-sm" type="button" data-act="go" data-view="liveries">' +
          icon("palette", 14) +
          " Lihat livery</button>" +
          '<button class="btn btn-primary btn-sm" type="button" data-act="add-creator">' +
          icon("plus", 14) +
          " Kru baru</button>",
      }) +
      '<div class="toolbar"><div class="search-box">' +
      icon("search", 15) +
      '<label class="sr-only" for="creatorSearch">Cari kru</label>' +
      '<input class="input" id="creatorSearch" type="search" placeholder="Cari nama, username, atau peran…" autocomplete="off">' +
      "</div><span class=\"result-count\" id=\"creatorResultCount\">" +
      filteredCreators().length +
      " kru</span></div>" +
      '<div id="creatorGridWrap">' +
      creatorGridMarkup() +
      "</div>"
    );
  }

  function creatorGridMarkup() {
    var list = filteredCreators();
    if (!list.length) {
      return (
        '<div class="empty-state"><span class="empty-icon">' +
        icon("users", 22) +
        "</span><h3>" +
        (creatorQuery ? "Kru tidak ditemukan" : "Belum ada kru") +
        "</h3><p>" +
        (creatorQuery
          ? "Coba kata kunci lain atau hapus isi pencarian."
          : "Tambahkan kreator pertama agar livery bisa dikreditkan dengan benar.") +
        "</p>" +
        (creatorQuery
          ? ""
          : '<button class="btn btn-primary btn-sm" type="button" data-act="add-creator">Tambah kru</button>') +
        "</div>"
      );
    }
    return (
      '<div class="creator-grid">' +
      list
        .map(function (creator) {
          var count = S.creatorLiveryCount(creator.id);
          return (
            '<article class="creator-tile"><div class="creator-tile-head">' +
            '<span class="creator-tile-avatar">' +
            esc(S.initials(creator.name)) +
            "</span><div><strong>" +
            esc(creator.name) +
            "</strong><span>@" +
            esc(creator.handle) +
            '</span></div><span class="tag">' +
            esc(creator.role) +
            "</span></div>" +
            "<p>" +
            esc(creator.note || "Belum ada catatan untuk kreator ini.") +
            '</p><div class="creator-tile-foot"><span>' +
            count +
            ' livery</span><div class="creator-actions">' +
            '<button class="row-action" type="button" title="Edit kru" aria-label="Edit ' +
            esc(creator.name) +
            '" data-act="edit-creator" data-id="' +
            esc(creator.id) +
            '">' +
            icon("pencil", 13) +
            "</button>" +
            '<button class="row-action is-danger" type="button" title="Hapus kru" aria-label="Hapus ' +
            esc(creator.name) +
            '" data-act="del-creator" data-id="' +
            esc(creator.id) +
            '">' +
            icon("trash", 13) +
            "</button>" +
            "</div></div></article>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function paintCreatorGrid() {
    var wrap = $("#creatorGridWrap");
    if (!wrap) return;
    wrap.innerHTML = creatorGridMarkup();
    var count = $("#creatorResultCount");
    if (count) count.textContent = filteredCreators().length + " kru";
  }

  function openCreatorModal(id) {
    var editing = id ? S.getCreator(id) : null;
    var draft = editing || { name: "", handle: "", role: "Livery artist", note: "" };

    var body =
      '<form id="creatorForm" class="creator-form" novalidate>' +
      '<div class="field"><label class="label" for="crName">Nama tampilan</label>' +
      '<input class="input" id="crName" type="text" value="' +
      esc(draft.name) +
      '" placeholder="Contoh: Rans" required data-autofocus></div>' +
      '<div class="field"><label class="label" for="crHandle">Username Discord</label>' +
      '<input class="input" id="crHandle" type="text" value="' +
      esc(draft.handle) +
      '" placeholder="contoh: rans" autocomplete="off"></div>' +
      '<div class="field"><label class="label" for="crRole">Peran</label>' +
      '<input class="input" id="crRole" type="text" list="creatorRoles" value="' +
      esc(draft.role) +
      '" placeholder="Livery artist">' +
      '<datalist id="creatorRoles">' +
      ROLES.map(function (role) {
        return '<option value="' + esc(role) + '"></option>';
      }).join("") +
      "</datalist></div>" +
      '<div class="field"><label class="label" for="crNote">Catatan</label>' +
      '<textarea class="textarea" id="crNote" placeholder="Gaya yang disukai, fokus pekerjaan, atau catatan kru">' +
      esc(draft.note || "") +
      "</textarea></div>" +
      '<div class="form-error" id="crError" role="alert">' +
      icon("alert", 15) +
      "<span></span></div></form>";

    UI.openModal({
      title: editing ? "Edit kru" : "Kru baru",
      subtitle: editing ? esc(editing.name) : "Tambahkan kreator yang mengerjakan livery RLE.",
      size: "mid",
      body: body,
      footer:
        '<button class="btn btn-outline" type="button" data-close-modal>Batal</button>' +
        '<button class="btn btn-primary" type="submit" form="creatorForm">' +
        icon("save", 15) +
        " Simpan kru</button>",
      onOpen: function (panel) {
        var form = panel.querySelector("#creatorForm");
        var errorBox = panel.querySelector("#crError");
        form.addEventListener("input", function () {
          errorNode(errorBox, "");
        });
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var payload = {
            name: form.querySelector("#crName").value,
            handle: form.querySelector("#crHandle").value,
            role: form.querySelector("#crRole").value,
            note: form.querySelector("#crNote").value,
          };
          var saveButton = panel.querySelector('button[type="submit"][form="creatorForm"]');
          if (saveButton && saveButton.disabled) return;
          if (saveButton) saveButton.disabled = true;
          errorNode(errorBox, "");
          var task = editing ? S.updateCreator(editing.id, payload) : S.addCreator(payload);
          task.then(function (result) {
            if (!result.ok) {
              if (saveButton) saveButton.disabled = false;
              errorNode(errorBox, result.message);
              return;
            }
            UI.closeModal();
            toast(
              editing ? "Kru diperbarui" : "Kru ditambahkan",
              payload.name + " tersimpan di daftar kru RLE.",
              "success"
            );
          });
        });
      },
    });
  }

  function confirmDeleteCreator(id) {
    var creator = S.getCreator(id);
    if (!creator) return;
    var count = S.creatorLiveryCount(id);
    UI.confirm({
      title: "Hapus kru?",
      message: creator.name,
      detail: count
        ? creator.name + " masih memegang " + count + " livery. Pindahkan livery ke kru lain dulu."
        : "Kreator akan dihapus dari daftar kru. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: count ? "Mengerti" : "Hapus kru",
      tone: count ? "neutral" : "danger",
      onConfirm: function () {
        S.deleteCreator(id).then(function (result) {
          if (result.ok) toast("Kru dihapus", creator.name + " keluar dari daftar kru.", "success");
          else toast("Belum bisa dihapus", result.message, "error");
        });
      },
    });
  }

  /* ---------------- admin fleet ---------------- */

  function adminFleetView() {
    var trucks = S.state.trucks;
    return (
      pageHead({
        eyebrow: "Armada RLE",
        title: "Armada",
        serif: "sebelas model, satu bahasa visual.",
        sub: "Semua model yang didukung klien. Buka livery pada model tertentu untuk melihat entri yang sudah ada atau menambah yang baru.",
        actions:
          '<button class="btn btn-primary btn-sm" type="button" data-act="add-livery">' +
          icon("plus", 14) +
          " Livery baru</button>",
      }) +
      '<div class="fleet-grid">' +
      trucks
        .map(function (truck) {
          var own = S.sortedLiveries().find(function (livery) {
            return livery.truckId === truck.id;
          });
          var count = S.truckLiveryCount(truck.id);
          return (
            '<article class="fleet-tile"><div class="fleet-visual">' +
            truckArt(truck, own || null) +
            '</div><div class="fleet-body"><div class="fleet-body-top"><div>' +
            '<span class="fleet-brand">' +
            esc(truck.brand) +
            '</span><span class="fleet-model">' +
            esc(truck.model) +
            '</span><p class="fleet-type">' +
            esc(truck.type || "Cab-over tractor") +
            "</p></div></div>" +
            '<div class="fleet-foot"><span>' +
            (count ? count + " livery" : "Belum ada livery") +
            '</span><button type="button" data-act="fleet-filter" data-id="' +
            esc(truck.id) +
            '">Buka livery</button></div></div></article>'
          );
        })
        .join("") +
      "</div>"
    );
  }

  /* ---------------- admin settings / branding ---------------- */

  function adminSettingsView() {
    var branding = S.state.branding;
    var stats = S.stats();

    var logoFrame = branding.logo
      ? '<img src="' + esc(branding.logo) + '" alt="Logo RLE saat ini" width="96" height="96">'
      : '<span class="logo-default">RLE</span>';

    return (
      pageHead({
        eyebrow: "Identitas situs",
        title: "Branding",
        serif: "dan kunci admin.",
        sub: "Ganti logo, atur slogan dan tautan Discord, lalu perbarui password admin. Semua perubahan langsung dipakai di halaman publik.",
      }) +
      '<div class="settings-grid">' +
      '<section class="settings-card settings-card--wide">' +
      '<div class="settings-head"><span class="settings-icon">' +
      icon("image", 16) +
      "</span><div><h3>Logo situs</h3><p>Dipakai di header, sidebar, favicon, dan halaman login.</p></div></div>" +
      '<div class="settings-body">' +
      '<div class="logo-upload-row"><div class="logo-frame">' +
      logoFrame +
      '</div><div class="logo-meta"><strong>' +
      (branding.logo ? "Logo kustom aktif" : "Logo teks RLE (default)") +
      "</strong><p>PNG, JPG, WebP, atau SVG. Maksimal 400 KB. Logo diunggah ke penyimpanan situs dan langsung tampil untuk semua pengunjung.</p>" +
      '<div class="logo-actions">' +
      '<button class="btn btn-primary btn-sm" type="button" data-act="upload-logo">' +
      icon("upload", 14) +
      " Upload logo</button>" +
      (branding.logo
        ? '<button class="btn btn-outline btn-sm" type="button" data-act="remove-logo">Hapus logo</button>'
        : "") +
      "</div></div></div>" +
      '<input id="logoInput" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>' +
      '<div class="settings-note">' +
      icon("info", 13) +
      "<span>Gunakan logo persegi atau lebar agar tidak terpotong. Logo akan tampil transparan di sidebar gelap.</span></div>" +
      "</div></section>" +
      '<section class="settings-card settings-card--narrow">' +
      '<div class="settings-head"><span class="settings-icon">' +
      icon("spark", 16) +
      "</span><div><h3>Identitas situs</h3><p>Slogan dan undangan Discord untuk member.</p></div></div>" +
      '<div class="settings-body"><form id="brandingForm" class="settings-form" novalidate>' +
      '<div class="field"><label class="label" for="sloganInput">Slogan</label>' +
      '<input class="input" id="sloganInput" type="text" value="' +
      esc(branding.slogan || "#JAGANAMABAIK") +
      '" placeholder="#JAGANAMABAIK"></div>' +
      '<div class="field"><label class="label" for="inviteInput">Tautan undangan Discord</label>' +
      '<input class="input" id="inviteInput" type="url" value="' +
      esc(branding.discordInvite || "") +
      '" placeholder="https://discord.gg/...">' +
      '<p class="field-note">Kosongkan jika belum ada. Tombol join tetap bisa dipakai untuk verifikasi username Discord.</p></div>' +
      '<div class="form-error" id="brandingError" role="alert">' +
      icon("alert", 15) +
      "<span></span></div>" +
      '<div class="settings-actions"><button class="btn btn-primary btn-sm" type="submit">Simpan identitas</button></div>' +
      "</form></div></section>" +
      '<section class="settings-card">' +
      '<div class="settings-head"><span class="settings-icon">' +
      icon("lock", 16) +
      "</span><div><h3>Password admin</h3><p>Ganti kredensial login admin. Minimal 6 karakter.</p></div></div>" +
      '<div class="settings-body"><form id="adminPassForm" class="settings-form" novalidate>' +
      '<div class="field"><label class="label" for="currentPass">Password saat ini</label>' +
      '<input class="input" id="currentPass" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label class="label" for="newPass">Password baru</label>' +
      '<input class="input" id="newPass" type="password" autocomplete="new-password" required></div>' +
      '<div class="field"><label class="label" for="confirmPass">Ulangi password baru</label>' +
      '<input class="input" id="confirmPass" type="password" autocomplete="new-password" required></div>' +
      '<div class="form-error" id="adminPassError" role="alert">' +
      icon("alert", 15) +
      "<span></span></div>" +
      '<div class="settings-actions"><button class="btn btn-primary btn-sm" type="submit">Perbarui password</button></div>' +
      "</form></div></section>" +
      '<section class="settings-card settings-danger">' +
      '<div class="settings-head"><span class="settings-icon">' +
      icon("alert", 16) +
      "</span><div><h3>Reset data situs</h3><p>Kembalikan livery, kru, dan branding ke data awal.</p></div></div>" +
      '<div class="settings-body"><div class="danger-row"><p>Semua perubahan situs, termasuk logo dan password livery, akan dihapus untuk semua pengunjung. Password admin tidak diubah.</p>' +
      '<button class="btn btn-danger btn-sm" type="button" data-act="reset-demo">Reset data situs</button></div>' +
      '<div class="settings-counts"><span>' +
      stats.liveries +
      " livery</span><span>" +
      stats.creators +
      " kru</span><span>" +
      stats.trucks +
      " model</span><span>" +
      stats.passwords +
      " password</span></div></div></section>" +
      "</div>"
    );
  }

  function handleLogoFile(event) {
    var input = event.target;
    var file = input.files && input.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast("Format tidak didukung", "Pilih file gambar PNG, JPG, WebP, atau SVG.", "error");
      input.value = "";
      return;
    }
    if (file.size > 400 * 1024) {
      toast("File terlalu besar", "Maksimal 400 KB untuk logo.", "error");
      input.value = "";
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      S.updateBranding({ logo: String(reader.result) }).then(function (result) {
        if (result.ok) toast("Logo diperbarui", "Logo baru langsung dipakai di seluruh situs.", "success");
        else toast("Logo gagal disimpan", result.message, "error");
      });
    };
    reader.onerror = function () {
      toast("Gagal membaca file", "Coba unggah ulang file gambar.", "error");
    };
    reader.readAsDataURL(file);
    input.value = "";
  }

  function submitBranding(event) {
    event.preventDefault();
    var slogan = $("#sloganInput").value.trim();
    var invite = $("#inviteInput").value.trim();
    var errorBox = $("#brandingError");
    if (invite && !/^https?:\/\/\S+$/i.test(invite)) {
      errorNode(errorBox, "Tautan undangan harus diawali http:// atau https://.");
      return;
    }
    errorNode(errorBox, "");
    var submit = event.target.querySelector('button[type="submit"]');
    if (submit && submit.disabled) return;
    if (submit) submit.disabled = true;
    S.updateBranding({
      slogan: slogan || "#JAGANAMABAIK",
      discordInvite: invite,
    }).then(function (result) {
      if (submit) submit.disabled = false;
      if (!result.ok) {
        errorNode(errorBox, result.message);
        return;
      }
      toast("Identitas disimpan", "Slogan dan tautan Discord sudah diperbarui.", "success");
    });
  }

  function submitAdminPassword(event) {
    event.preventDefault();
    var current = $("#currentPass").value;
    var next = $("#newPass").value;
    var confirm = $("#confirmPass").value;
    var errorBox = $("#adminPassError");
    if (next !== confirm) {
      errorNode(errorBox, "Konfirmasi password baru belum sama.");
      return;
    }
    var submit = event.target.querySelector('button[type="submit"]');
    if (submit && submit.disabled) return;
    if (submit) submit.disabled = true;
    S.changeAdminPassword(current, next).then(function (result) {
      if (submit) submit.disabled = false;
      if (!result.ok) {
        errorNode(errorBox, result.message);
        return;
      }
      errorNode(errorBox, "");
      event.target.reset();
      toast("Password admin diperbarui", "Gunakan password baru saat login berikutnya.", "success");
    });
  }

  function confirmRemoveLogo() {
    UI.confirm({
      title: "Hapus logo kustom?",
      message: "Logo teks RLE akan dipakai kembali.",
      detail: "Kamu bisa mengunggah logo baru kapan saja dari halaman ini.",
      confirmLabel: "Hapus logo",
      tone: "danger",
      onConfirm: function () {
        S.updateBranding({ logo: "" }).then(function (result) {
          if (result.ok) toast("Logo dihapus", "Situs kembali memakai monogram RLE.", "success");
          else toast("Logo gagal dihapus", result.message, "error");
        });
      },
    });
  }

  function confirmReset() {
    UI.confirm({
      title: "Reset semua data situs?",
      message: "Livery, kru, dan branding kembali ke kondisi awal.",
      detail:
        "Logo kustom, password livery, dan perubahan lain akan hilang untuk semua pengunjung. Password admin tidak diubah.",
      confirmLabel: "Reset data",
      tone: "danger",
      onConfirm: function () {
        S.resetDemo().then(function (result) {
          if (!result.ok) {
            toast("Reset gagal", result.message, "error");
            return;
          }
          liveryQuery = "";
          liveryTruck = "";
          creatorQuery = "";
          memberQuery = "";
          memberTruck = "";
          toast("Data situs direset", "Koleksi dan branding kembali seperti semula.", "success");
        });
      },
    });
  }

  /* ---------------- member views ---------------- */

  function memberOverviewView() {
    var session = S.getSession();
    var stats = S.stats();
    var list = S.sortedLiveries();
    var recent = list.slice(0, 4);
    var invite = S.state.branding.discordInvite;

    var hero =
      '<div class="member-hero"><div class="member-hero-copy">' +
      '<span class="tag">' +
      icon("shield", 11) +
      " Akses member aktif</span>" +
      "<h2>Halo, " +
      esc(session.name) +
      '.<span class="serif">Password menantimu.</span></h2>' +
      "<p>Koleksi livery RLE terbuka untukmu. Pilih livery, lihat hasil dan pola yang diunggah, lalu salin password untuk dipasang di game.</p></div>" +
      '<div class="member-hero-actions">' +
      '<button class="btn btn-soft btn-sm" type="button" data-act="go" data-view="collection">' +
      icon("palette", 14) +
      " Jelajahi koleksi</button>" +
      (invite
        ? '<a class="btn btn-outline btn-sm" href="' +
          esc(invite) +
          '" target="_blank" rel="noopener noreferrer">Buka Discord ' +
          icon("external", 13) +
          "</a>"
        : '<button class="btn btn-outline btn-sm" type="button" data-act="community-info">Info komunitas</button>') +
      "</div></div>";

    var metrics =
      '<div class="metric-strip">' +
      metric("palette", "Livery tersedia", stats.liveries, "Siap dipasang") +
      metric("key", "Password siap", stats.passwords, stats.missingPasswords ? stats.missingPasswords + " belum dirilis" : "Semua siap") +
      metric("truck", "Model truk", stats.trucks, "Bisa dipakai semua livery") +
      metric("users", "Kru kreator", stats.creators, "Di balik setiap livery") +
      "</div>";

    var recentPanel =
      '<section class="panel panel--wide"><div class="panel-head"><div><h3>Livery terbaru</h3><span class="panel-kicker">Empat entri terakhir</span></div>' +
      '<button class="panel-link" type="button" data-act="go" data-view="collection">Lihat semua</button></div>' +
      (recent.length
        ? recent
            .map(function (livery) {
              var truck = S.getTruck(livery.truckId);
              var creator = S.getCreator(livery.creatorId);
              return (
                '<button class="mini-row" type="button" data-act="open-livery" data-id="' +
                esc(livery.id) +
                '"><span class="mini-thumb">' +
                (truck ? liveryArt(truck, livery) : "") +
                '</span><span><span class="mini-name">' +
                esc(livery.name) +
                '</span><span class="mini-meta">' +
                esc(truck ? truck.full : "Truk dihapus") +
                " · " +
                esc(creator ? creator.name : "RLE Studio") +
                '</span></span><span class="tag ' +
                (livery.password ? "tag-success" : "tag-warning") +
                '">' +
                (livery.password ? "Siap" : "Belum") +
                "</span></button>"
              );
            })
            .join("")
        : '<div class="table-empty"><strong>Koleksi belum tersedia</strong><p>Admin belum menambahkan livery. Cek lagi nanti.</p></div>') +
      "</section>";

    var accessPanel =
      '<section class="panel panel--narrow"><div class="panel-head"><div><h3>Status akses</h3><span class="panel-kicker">Sesi aktif di perangkat ini</span></div></div>' +
      '<div class="showcase-meta"><span class="tag tag-success">' +
      icon("discord", 11) +
      " Discord terhubung</span><span class=\"tag\">Member</span></div>" +
      '<p class="showcase-note">Kamu masuk sebagai <strong>@' +
      esc(session.name) +
      "</strong>. Password livery bisa dibuka dari koleksi selama sesi ini aktif.</p>" +
      '<div class="creator-card"><span class="creator-avatar">' +
      esc(S.initials(session.name)) +
      '</span><div><span class="creator-label">Akun member</span><strong>@' +
      esc(session.name) +
      '</strong><span class="creator-handle">Akses member RLE</span></div></div>' +
      '<div class="quick-actions"><button type="button" data-act="go" data-view="collection">' +
      icon("palette", 12) +
      " Buka koleksi</button>" +
      '<button type="button" data-act="community-info">' +
      icon("discord", 12) +
      " Info Discord</button></div>" +
      '<div class="settings-note" style="margin-top:12px">' +
      icon("info", 13) +
      "<span>Jangan bagikan password di luar kru RLE. Kredit kreator wajib tetap ada saat livery dipakai.</span></div></section>";

    return hero + metrics + '<div class="member-grid">' + recentPanel + accessPanel + "</div>";
  }

  function memberFiltered() {
    var query = memberQuery.trim().toLowerCase();
    return S.sortedLiveries().filter(function (livery) {
      if (memberTruck && livery.truckId !== memberTruck) return false;
      if (!query) return true;
      var truck = S.getTruck(livery.truckId);
      var creator = S.getCreator(livery.creatorId);
      return (livery.name + " " + livery.note + " " + (truck ? truck.full : "") + " " + (creator ? creator.name : ""))
        .toLowerCase()
        .indexOf(query) !== -1;
    });
  }

  function memberCollectionView() {
    var trucks = S.state.trucks
      .map(function (truck) {
        return '<option value="' + esc(truck.id) + '">' + esc(truck.full) + "</option>";
      })
      .join("");

    return (
      pageHead({
        eyebrow: "Koleksi member",
        title: "Koleksi livery",
        serif: "siap dipasang.",
        sub: "Semua livery RLE dalam satu tempat. Klik salah satu untuk melihat hasil livery dan membuka password.",
        actions:
          '<button class="btn btn-outline btn-sm" type="button" data-act="go" data-view="guide">' +
          icon("info", 14) +
          " Panduan pakai</button>",
      }) +
      '<div class="toolbar"><div class="search-box">' +
      icon("search", 15) +
      '<label class="sr-only" for="memberSearch">Cari livery</label>' +
      '<input class="input" id="memberSearch" type="search" placeholder="Cari livery atau kreator…" autocomplete="off">' +
      "</div>" +
      '<label class="sr-only" for="memberTruckFilter">Filter truk</label>' +
      '<select class="select" id="memberTruckFilter"><option value="">Semua truk</option>' +
      trucks +
      "</select>" +
      '<span class="result-count" id="memberResultCount">' +
      memberFiltered().length +
      " livery</span></div>" +
      '<div id="memberGridWrap">' +
      memberGridMarkup() +
      "</div>"
    );
  }

  function memberGridMarkup() {
    var list = memberFiltered();
    if (!list.length) {
      var filtered = Boolean(memberQuery || memberTruck);
      return (
        '<div class="empty-state" style="grid-column:1/-1"><span class="empty-icon">' +
        icon("palette", 22) +
        "</span><h3>" +
        (filtered ? "Livery tidak ditemukan" : "Koleksi masih kosong") +
        "</h3><p>" +
        (filtered
          ? "Coba kata kunci lain atau pilih semua truk."
          : "Admin belum menambahkan livery. Cek kembali setelah ada pembaruan.") +
        "</p>" +
        (filtered
          ? '<button class="btn btn-outline btn-sm" type="button" id="resetMemberFilters">Reset filter</button>'
          : "") +
        "</div>"
      );
    }

    return (
      '<div class="ml-grid">' +
      list
        .map(function (livery) {
          var truck = S.getTruck(livery.truckId);
          var creator = S.getCreator(livery.creatorId);
          return (
            '<article class="ml-card"><div class="ml-visual"><button type="button" style="display:block;width:100%;padding:0;border:0;background:none" data-act="open-livery" data-id="' +
            esc(livery.id) +
            '" aria-label="Lihat ' +
            esc(livery.name) +
            '">' +
            (truck ? liveryArt(truck, livery) : "") +
            "</button></div>" +
            '<div class="ml-body"><span class="tag ' +
            (livery.password ? "tag-success" : "tag-warning") +
            '" style="align-self:flex-start">' +
            (livery.password ? "Password siap" : "Belum dirilis") +
            "</span><h3 style=\"margin-top:7px\">" +
            esc(livery.name) +
            '</h3><p class="ml-meta">' +
            esc(truck ? truck.full : "Truk dihapus") +
            '</p><p class="ml-creator">oleh ' +
            esc(creator ? creator.name : "RLE Studio") +
            " · @" +
            esc(creator ? creator.handle : "rle") +
            "</p>" +
            '<div class="ml-actions">' +
            '<button class="btn btn-outline btn-sm" type="button" data-act="open-livery" data-id="' +
            esc(livery.id) +
            '">' +
            icon("eye", 12) +
            " Lihat</button>" +
            (livery.password
              ? '<button class="btn btn-primary btn-sm" type="button" data-act="open-livery" data-id="' +
                esc(livery.id) +
                '" data-reveal="true">' +
                icon("key", 12) +
                " Password</button>"
              : '<button class="btn btn-outline btn-sm" type="button" disabled>Belum dirilis</button>') +
            "</div></div></article>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function paintMemberGrid() {
    var wrap = $("#memberGridWrap");
    if (!wrap) return;
    wrap.innerHTML = memberGridMarkup();
    var count = $("#memberResultCount");
    if (count) count.textContent = memberFiltered().length + " livery";
    var reset = $("#resetMemberFilters");
    if (reset) {
      reset.addEventListener("click", function () {
        memberQuery = "";
        memberTruck = "";
        renderView();
      });
    }
  }

  function memberGuideView() {
    var steps = [
      ["Buka koleksi", "Masuk ke halaman Koleksi Livery untuk melihat semua livery yang dirilis RLE."],
      ["Pilih livery", "Klik livery yang kamu suka. Tab Hasil dan Skema menampilkan gambar resmi dari RLE."],
      ["Salin password", "Tekan tombol password, tampilkan, lalu salin. Password hanya untuk kru RLE."],
      ["Pasang di game", "Tempel password di Truckers of Europe 3. Cek ulang livery dan pola sebelum jalan."],
    ];

    return (
      pageHead({
        eyebrow: "Panduan member",
        title: "Cara pakai",
        serif: "password livery.",
        sub: "Empat langkah singkat dari koleksi sampai truk berjalan dengan livery RLE. Tidak ada langkah tersembunyi.",
      }) +
      '<div class="guide-grid"><section class="guide-card"><h3 class="guide-card-head">Empat langkah</h3>' +
      '<p class="guide-card-sub">Ikuti urutan ini saat memasang livery baru.</p>' +
      '<ol class="guide-steps">' +
      steps
        .map(function (step, index) {
          return (
            '<li><span class="guide-num">' +
            String(index + 1).padStart(2, "0") +
            "</span><div><strong>" +
            esc(step[0]) +
            "</strong><p>" +
            esc(step[1]) +
            "</p></div></li>"
          );
        })
        .join("") +
      "</ol>" +
      '<div class="guide-cta"><button class="btn btn-primary" type="button" data-act="go" data-view="collection">' +
      icon("palette", 15) +
      " Buka koleksi sekarang</button></div></section>" +
      '<aside class="rules-card"><h3>Aturan kru</h3><p class="rules-sub">Akses password berarti kamu ikut menjaga livery RLE.</p>' +
      '<ul class="rules-list">' +
      [
        "Jangan bagikan password ke luar kru RLE.",
        "Tetap cantumkan nama kreator saat memakai livery.",
        "Dilarang menjual atau mengunggah ulang livery.",
        "Laporkan password yang bocor ke admin atau moderator.",
      ]
        .map(function (rule) {
          return "<li>" + icon("check", 13) + "<span>" + esc(rule) + "</span></li>";
        })
        .join("") +
      "</ul>" +
      '<p class="rules-foot">Pelanggaran aturan bisa membuat akses password dicabut.</p>' +
      "</aside></div>"
    );
  }

  function memberCommunityView() {
    var invite = S.state.branding.discordInvite;
    var rules = [
      "Gunakan nama Discord yang sama dengan saat verifikasi.",
      "Bahas livery, rute, dan armada dengan bahasa yang sopan.",
      "Password livery hanya untuk anggota yang sudah terverifikasi.",
      "Jangan kirim tautan undangan ke luar kru tanpa izin admin.",
    ];

    return (
      pageHead({
        eyebrow: "Komunitas RLE",
        title: "Discord",
        serif: "rumah kedua armada.",
        sub: "Server Discord adalah tempat password dibagikan, kru berkoordinasi, dan livery baru diumumkan.",
      }) +
      '<div class="community-cards"><section class="discord-card"><span class="discord-mark">' +
      icon("discord", 22) +
      "</span>" +
      '<h3>Server RLE</h3><p>' +
      (invite
        ? "Undangan sudah aktif. Buka server untuk mengobrol dengan kru dan mengikuti pengumuman livery terbaru."
        : "Admin belum memasang tautan undangan. Kamu tetap bisa melihat koleksi, tetapi tautan server perlu diatur lebih dulu.") +
      "</p>" +
      '<span class="tag">' +
      icon("info", 11) +
      " " +
      (invite ? "Undangan aktif" : "Tautan belum diatur") +
      "</span>" +
      (invite
        ? '<a class="btn" href="' +
          esc(invite) +
          '" target="_blank" rel="noopener noreferrer">Buka undangan Discord ' +
          icon("external", 14) +
          "</a>"
        : '<button class="btn" type="button" data-act="community-info">Cara mendapatkan tautan</button>') +
      "</section>" +
      '<section class="member-rules"><h3>Aturan komunitas</h3><p>Berlaku untuk semua member terverifikasi.</p><ul>' +
      rules
        .map(function (rule) {
          return "<li>" + icon("check", 13) + "<span>" + esc(rule) + "</span></li>";
        })
        .join("") +
      "</ul></section></div>"
    );
  }

  /* ---------------- boot ---------------- */

  function boot(loaded) {
    UI.applyBranding();
    setupLogin();

    document.addEventListener("rle:change", function () {
      var session = S.getSession();
      if (session && !$("#dashApp").hidden) refreshApp();
    });

    document.addEventListener("rle:session", function (event) {
      if (event.detail) {
        enterApp(event.detail);
      } else {
        showLogin();
      }
    });

    if (loaded === false) {
      toast(
        "Data situs belum termuat",
        "Server tidak bisa dihubungi. Periksa koneksi internet lalu muat ulang halaman sebelum login atau menyimpan perubahan.",
        "error"
      );
    }

    var session = S.getSession();
    if (session) enterApp(session);
    else showLogin();
  }

  S.ready.then(boot);
})();
