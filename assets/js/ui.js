/* =========================================================
   Shared UI: brand mark, icons, modals, toasts, join flow
   ========================================================= */

(function () {
  "use strict";

  var ICONS = {
    "arrow-up-right": '<path d="M7 17 17 7M8 7h9v9"/>',
    "arrow-right": '<path d="M4 12h15M13 6l6 6-6 6"/>',
    "chevron-left": '<path d="m14 6-6 6 6 6"/>',
    "chevron-right": '<path d="m10 6 6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 0 1 8 0v2"/><path d="M12 14v2"/>',
    unlock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V8a4 4 0 0 1 7.2-2.4"/><path d="M12 14v2"/>',
    copy: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
    check: '<path d="m5 13 4 4L19 7"/>',
    eye: '<path d="M2 12s3.4-6 10-6 10 6 10 6-3.4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    "eye-off": '<path d="M4 4l16 16"/><path d="M9.7 5.5A10.7 10.7 0 0 1 12 5c6.6 0 10 6 10 6a17.5 17.5 0 0 1-3.2 3.9"/><path d="M6.2 7.8A16.8 16.8 0 0 0 2 11s3.4 6 10 6a11 11 0 0 0 4.4-.9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pencil: '<path d="m4 20 4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"/><path d="m13.5 6 3 3"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    truck: '<path d="M3 17V8h11v9"/><path d="M14 11h4l3 4v2h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/><path d="M3 17h2M9 17h6.5"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1a5.5 5.5 0 0 1 11 0v1"/><path d="M16 5.5a3 3 0 0 1 0 5.8"/><path d="M17.5 14.2a5.5 5.5 0 0 1 3 4.8v1"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a2.2 2.2 0 0 0 1.4-3.9 2.2 2.2 0 0 1 1.4-3.9H18A3 3 0 0 0 21 10c0-4-4-7-9-7Z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="10" cy="6.8" r=".8"/><circle cx="14.5" cy="7" r=".8"/>',
    home: '<path d="m4 11 8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 13.5v-3l-2-.6a6.5 6.5 0 0 0-.8-1.9l1-1.8-2.1-2.1-1.8 1a6.5 6.5 0 0 0-1.9-.8L10.5 2h-3l-.6 2a6.5 6.5 0 0 0-1.9.8l-1.8-1-2.1 2.1 1 1.8a6.5 6.5 0 0 0-.8 1.9L0 10.5v3l2 .6a6.5 6.5 0 0 0 .8 1.9l-1 1.8 2.1 2.1 1.8-1a6.5 6.5 0 0 0 1.9.8l.6 2h3l.6-2a6.5 6.5 0 0 0 .8-1.9l1.8 1 2.1-2.1-1-1.8a6.5 6.5 0 0 0 .8-1.9l2-.6Z" transform="translate(2.5 0) scale(.8)"/>',
    discord: '<path d="M8.5 8.5c2.3-1.1 4.7-1.1 7 0M8.5 8.5A14 14 0 0 0 6.7 17c1 1 2.3 1.6 3.4 1.8l.8-1.4M15.5 8.5a14 14 0 0 1 1.8 8.5c-1 1-2.3 1.6-3.4 1.8l-.8-1.4M9.5 14.2h.01M14.5 14.2h.01M7.5 18.8 5 20l.7-3"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    logout: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M8 12h10"/>',
    shield: '<path d="M12 3 5 6v5c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z"/><path d="m9 11.5 2 2 4-4"/>',
    key: '<circle cx="8" cy="14" r="4"/><path d="m11 11 8-8M16 6l2 2M14 8l2 2"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 5.5-5.5L14 17l2.5-2.5L21 19"/>',
    alert: '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 9v5M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5H5V6h5"/>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    play: '<path d="M8 5v14l11-7L8 5Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    save: '<path d="M5 4h11l3 3v13H5V4Z"/><path d="M8 4v6h8V4M8 20v-6h8v6"/>',
  };

  function icon(name, size) {
    var path = ICONS[name] || ICONS.info;
    return (
      '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="round" aria-hidden="true">' +
      path +
      "</svg>"
    );
  }

  function defaultLogo() {
    return (
      '<svg viewBox="0 0 48 48" role="img" aria-label="Logo RLE">' +
      '<rect width="48" height="48" fill="none"/>' +
      '<path d="M7 39 19 9h6L13 39Z" fill="#f8f3ff" opacity=".16"/>' +
      '<text x="24" y="30.5" text-anchor="middle" font-family="Anton, Arial Narrow, sans-serif" font-size="16" letter-spacing=".6" fill="#fff">RLE</text>' +
      '<path d="M11 37h26" stroke="#e9d5ff" stroke-width="1.6" opacity=".7"/>' +
      "</svg>"
    );
  }

  function logoSrc() {
    var branding = window.RLEStore.state.branding;
    return branding.logo || "";
  }

  function logoMarkup() {
    var src = logoSrc();
    if (src) {
      return '<img src="' + window.RLEStore.esc(src) + '" alt="Logo RLE" width="44" height="44">';
    }
    return defaultLogo();
  }

  function applyBranding() {
    var branding = window.RLEStore.state.branding;
    document.querySelectorAll("[data-brand-logo]").forEach(function (node) {
      node.innerHTML = logoMarkup();
    });
    document.querySelectorAll("[data-slogan]").forEach(function (node) {
      node.textContent = branding.slogan || "#JAGANAMABAIK";
    });
    document.querySelectorAll("[data-discord-invite]").forEach(function (node) {
      if (node.tagName === "A") {
        if (branding.discordInvite) {
          node.href = branding.discordInvite;
          node.removeAttribute("aria-disabled");
        } else {
          node.removeAttribute("href");
          node.setAttribute("aria-disabled", "true");
        }
      }
    });
    var favicon = document.querySelector('link[rel="icon"]');
    if (favicon) {
      if (branding.logo) {
        favicon.href = branding.logo;
      } else {
        favicon.href =
          "data:image/svg+xml," +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#7434e8"/><text x="24" y="31" text-anchor="middle" font-family="Arial Narrow,Arial" font-size="17" font-weight="700" fill="#fff">RLE</text><path d="M11 38h26" stroke="#e9d5ff" stroke-width="2"/></svg>'
          );
      }
    }
  }

  /* ---------------- modal ---------------- */

  var activeModal = null;
  var lastFocus = null;
  var modalCounter = 0;

  function focusables(panel) {
    return Array.prototype.slice.call(
      panel.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function onKeydown(event) {
    if (!activeModal) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    var nodes = focusables(activeModal.panel);
    if (!nodes.length) {
      event.preventDefault();
      return;
    }
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openModal(options) {
    if (activeModal) closeModal(true);
    lastFocus = document.activeElement;
    modalCounter += 1;
    var titleId = "modal-title-" + modalCounter;
    var overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.setAttribute("role", "presentation");
    overlay.innerHTML =
      '<div class="modal ' +
      (options.size ? "modal--" + options.size : "") +
      '" role="dialog" aria-modal="true" aria-labelledby="' +
      titleId +
      '">' +
      '<div class="modal-head">' +
      "<div><h2 id=\"" +
      titleId +
      '">' +
      options.title +
      "</h2>" +
      (options.subtitle ? "<p>" + options.subtitle + "</p>" : "") +
      "</div>" +
      '<button type="button" class="modal-close" data-close-modal aria-label="Tutup dialog">' +
      icon("close", 18) +
      "</button>" +
      "</div>" +
      '<div class="modal-body">' +
      options.body +
      "</div>" +
      (options.footer ? '<div class="modal-foot">' + options.footer + "</div>" : "") +
      "</div>";
    document.body.appendChild(overlay);
    document.body.classList.add("no-scroll");
    overlay.addEventListener("mousedown", function (event) {
      if (event.target === overlay) closeModal();
    });
    overlay.querySelectorAll("[data-close-modal]").forEach(function (button) {
      button.addEventListener("click", function () {
        closeModal();
      });
    });
    document.addEventListener("keydown", onKeydown);
    requestAnimationFrame(function () {
      overlay.classList.add("is-open");
      var target = overlay.querySelector("[data-autofocus]") || overlay.querySelector(".modal-close");
      if (target) target.focus();
    });
    activeModal = { overlay: overlay, panel: overlay.querySelector(".modal") };
    if (options.onOpen) options.onOpen(activeModal.panel, overlay);
    return activeModal.panel;
  }

  function closeModal(instant) {
    if (!activeModal) return;
    var current = activeModal;
    activeModal = null;
    document.removeEventListener("keydown", onKeydown);
    current.overlay.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    if (instant) {
      current.overlay.remove();
    } else {
      window.setTimeout(function () {
        current.overlay.remove();
      }, 260);
    }
    if (lastFocus && document.contains(lastFocus)) {
      lastFocus.focus();
    }
    lastFocus = null;
  }

  /* ---------------- toast ---------------- */

  function toast(options) {
    var root = document.getElementById("toastRoot");
    if (!root) {
      root = document.createElement("div");
      root.className = "toast-root";
      root.id = "toastRoot";
      root.setAttribute("aria-live", "polite");
      document.body.appendChild(root);
    }
    var type = options.type || "info";
    var glyph = type === "success" ? "check" : type === "error" ? "alert" : "info";
    var node = document.createElement("div");
    node.className = "toast is-" + type;
    node.setAttribute("role", "status");
    node.innerHTML =
      '<span class="toast-icon">' +
      icon(glyph, 15) +
      "</span>" +
      '<div class="toast-copy"><strong>' +
      window.RLEStore.esc(options.title || "RLE") +
      "</strong>" +
      (options.message ? window.RLEStore.esc(options.message) : "") +
      "</div>";
    root.appendChild(node);
    window.setTimeout(function () {
      node.classList.add("is-out");
      window.setTimeout(function () {
        node.remove();
      }, 260);
    }, 4600);
  }

  /* ---------------- confirm ---------------- */

  function confirmAction(options) {
    openModal({
      title: options.title || "Konfirmasi",
      subtitle: options.message || "",
      size: "small",
      body:
        '<div class="confirm-box">' +
        '<span class="confirm-icon ' +
        (options.tone === "danger" ? "is-danger" : "") +
        '">' +
        icon(options.tone === "danger" ? "alert" : "info", 20) +
        "</span>" +
        "<p>" +
        (options.detail || "Tindakan ini langsung dijalankan.") +
        "</p>" +
        "</div>",
      footer:
        '<button type="button" class="btn btn-outline" data-close-modal>Batal</button>' +
        '<button type="button" class="btn ' +
        (options.tone === "danger" ? "btn-danger" : "btn-primary") +
        '" data-confirm-action data-autofocus>' +
        (options.confirmLabel || "Lanjutkan") +
        "</button>",
      onOpen: function (panel) {
        panel.querySelector("[data-confirm-action]").addEventListener("click", function () {
          if (options.onConfirm) options.onConfirm();
          closeModal();
        });
      },
    });
  }

  /* ---------------- join / member verification ---------------- */

  function openJoin(options) {
    var opts = options || {};
    var session = window.RLEStore.getSession();
    if (session) {
      openModal({
        title: "Sudah di dalam",
        subtitle: "Akun ini sudah punya akses ke password livery.",
        body:
          '<div class="join-done">' +
          '<span class="join-done-icon">' +
          icon("shield", 24) +
          "</span>" +
          "<h3>" +
          (session.role === "admin" ? "Kamu masuk sebagai admin" : "Discord sudah terhubung") +
          "</h3>" +
          "<p>" +
          (session.role === "admin"
            ? "Admin bisa melihat dan mengelola semua password livery dari dashboard."
            : "Password livery bisa dibuka dari koleksi atau dashboard member.") +
          "</p></div>",
        footer:
          '<button type="button" class="btn btn-outline" data-close-modal>Tutup</button>' +
          '<a class="btn btn-primary" href="dashboard.html">Buka dashboard</a>',
      });
      return;
    }

    var invite = window.RLEStore.state.branding.discordInvite;
    var hasInvite = Boolean(invite);
    var body =
      '<div class="join-flow">' +
      '<div class="join-status">' +
      '<span class="join-status-icon">' +
      icon("discord", 22) +
      "</span>" +
      "<div><strong>Password ada di Discord</strong><p>" +
      (hasInvite
        ? "Join server RLE, lalu verifikasi handle Discord kamu untuk membuka password."
        : "Admin belum memasang tautan undangan Discord. Verifikasi username tetap bisa dilakukan untuk membuka akses member.") +
      "</p></div></div>" +
      (hasInvite
        ? '<a class="btn btn-primary btn-block" href="' +
          window.RLEStore.esc(invite) +
          '" target="_blank" rel="noopener noreferrer">Buka undangan Discord RLE ' +
          icon("external", 15) +
          "</a>"
        : '<div class="inline-note">' +
          icon("info", 15) +
          "<span>Tautan undangan Discord bisa diatur admin di menu <strong>Branding</strong>.</span>" +
          "</div>") +
      '<form class="join-form" id="joinForm" novalidate>' +
      '<div class="field">' +
      '<label class="label" for="joinHandle">Username Discord</label>' +
      '<input class="input" id="joinHandle" name="handle" type="text" autocomplete="username" placeholder="contoh: rans" data-autofocus required>' +
      "</div>" +
      '<label class="check join-check"><input type="checkbox" id="joinConfirm" name="confirm"> <span>' +
      (hasInvite
        ? "Saya sudah bergabung di server Discord RLE dan menyetujui password tidak dibagikan ulang."
        : "Saya paham password hanya untuk kru RLE dan tidak akan dibagikan ulang.") +
      "</span></label>" +
      '<div class="form-error" id="joinError" role="alert">' +
      icon("alert", 15) +
      "<span></span></div>" +
      '<button class="btn btn-primary btn-block" type="submit">' +
      icon("unlock", 16) +
      " Verifikasi dan buka akses</button>" +
      "</form>" +
      '<p class="join-fineprint">Sesi akses disimpan di perangkat ini. Password hanya untuk kru RLE, jangan dibagikan ke luar komunitas.</p>' +
      "</div>";

    openModal({
      title: "Ambil akses member",
      subtitle: "Akses password dibuka setelah kamu terhubung dengan Discord RLE.",
      body: body,
      onOpen: function (panel) {
        var form = panel.querySelector("#joinForm");
        var error = panel.querySelector("#joinError");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          var handle = panel.querySelector("#joinHandle").value;
          var confirmed = panel.querySelector("#joinConfirm").checked;
          var submitButton = form.querySelector('button[type="submit"]');
          if (submitButton && submitButton.disabled) return;
          if (submitButton) submitButton.disabled = true;
          error.classList.remove("is-visible");
          window.RLEStore.loginMember(handle, confirmed).then(function (result) {
            if (submitButton) submitButton.disabled = false;
            if (!result.ok) {
              error.querySelector("span").textContent = result.message;
              error.classList.add("is-visible");
              panel.querySelector("#joinHandle").setAttribute("aria-invalid", "true");
              error.scrollIntoView({ block: "nearest" });
              return;
            }
            closeModal();
            toast({
              title: "Akses member aktif",
              message: "Password livery sekarang bisa dibuka. Jangan bagikan ke luar kru.",
              type: "success",
            });
            if (opts.onDone) opts.onDone(result.session);
          });
        });
      },
    });
  }

  window.RLEUI = {
    icon: icon,
    defaultLogo: defaultLogo,
    logoMarkup: logoMarkup,
    applyBranding: applyBranding,
    openModal: openModal,
    closeModal: closeModal,
    toast: toast,
    confirm: confirmAction,
    openJoin: openJoin,
  };
})();
