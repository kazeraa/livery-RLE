/* =========================================================
   RLE seed content
   The fleet list follows the models requested for the club.
   Crew, livery, and activity entries are demo content and are
   labelled as such in the UI. Every entry can be managed.
   ========================================================= */

(function () {
  "use strict";

  var TRUCKS = [
    { id: "man-tgx", brand: "MAN", model: "TGX", full: "MAN TGX", roofY: 48, accent: "#8b5cf6", type: "Cab-over tractor", photo: "assets/img/trucks/man-tgx.jpg" },
    { id: "man-tga", brand: "MAN", model: "TGA", full: "MAN TGA", roofY: 66, accent: "#7c5cf6", type: "Cab-over tractor", photo: "assets/img/trucks/man-tga.jpg" },
    { id: "volvo-fh", brand: "Volvo", model: "FH", full: "Volvo FH", roofY: 45, accent: "#6d7cf6", type: "Cab-over tractor", photo: "assets/img/trucks/volvo-fh.jpg" },
    { id: "scania-r", brand: "Scania", model: "R", full: "Scania R", roofY: 56, accent: "#b15cf6", type: "Cab-over tractor", photo: "assets/img/trucks/scania-r.jpg" },
    { id: "scania-s", brand: "Scania", model: "S", full: "Scania S", roofY: 46, accent: "#c05cf0", type: "Cab-over tractor", photo: "assets/img/trucks/scania-s.jpg" },
    { id: "daf-xf", brand: "DAF", model: "XF", full: "DAF XF", roofY: 52, accent: "#5f6bf2", type: "Cab-over tractor", photo: "assets/img/trucks/daf-xf.jpg" },
    { id: "ford-fmax", brand: "Ford", model: "F-MAX", full: "Ford F-MAX", roofY: 50, accent: "#5fa8f2", type: "Cab-over tractor", photo: "assets/img/trucks/ford-fmax.jpg" },
    { id: "mercedes-actros", brand: "Mercedes", model: "Actros", full: "Mercedes Actros", roofY: 48, accent: "#9d8cf5", type: "Cab-over tractor", photo: "assets/img/trucks/mercedes-actros.jpg" },
    { id: "mercedes-axor", brand: "Mercedes", model: "Axor", full: "Mercedes Axor", roofY: 70, accent: "#b0a2f5", type: "Cab-over tractor", photo: "assets/img/trucks/mercedes-axor.jpg" },
    { id: "renault-t", brand: "Renault", model: "T", full: "Renault T", roofY: 52, accent: "#d08cf0", type: "Cab-over tractor", photo: "assets/img/trucks/renault-t.jpg" },
    { id: "iveco-sway", brand: "Iveco", model: "S-Way", full: "Iveco S-Way", roofY: 50, accent: "#e08cf0", type: "Cab-over tractor", photo: "assets/img/trucks/iveco-sway.jpg" },
  ];

  var CREATORS = [
    { id: "c-rans", name: "Rans", handle: "rans", role: "Founder", note: "Pemegang arah visual RLE." },
    { id: "c-aksa", name: "Aksa", handle: "aksa.builds", role: "Livery artist", note: "Spesialis garis agresif dan decal." },
    { id: "c-nayla", name: "Nayla", handle: "naylivery", role: "Painter", note: "Suka warna lembut dan gradasi." },
    { id: "c-bima", name: "Bima", handle: "bimasena", role: "Designer", note: "Merancang pola dan tipografi." },
    { id: "c-kayla", name: "Kayla", handle: "kay.studio", role: "Moderator", note: "Menjaga kru dan distribusi password." },
  ];

  var LIVERIES = [
    {
      id: "l-violet-surge",
      name: "Violet Surge",
      truckId: "man-tgx",
      creatorId: "c-rans",
      pattern: "surge",
      colorA: "#7c3aed",
      colorB: "#1b0b33",
      accent: "#e9d5ff",
      password: "RLE-SURGE-01",
      note: "Signature pertama RLE. Ungu pekat dengan sapuan diagonal.",
      createdAt: "2026-11-28T10:20:00+07:00",
    },
    {
      id: "l-night-claw",
      name: "Night Claw",
      truckId: "scania-s",
      creatorId: "c-aksa",
      pattern: "claw",
      colorA: "#a855f7",
      colorB: "#12051f",
      accent: "#f0abfc",
      password: "RLE-CLAW-77",
      note: "Tiga cakar neon untuk Scania S. Dibuat untuk sesi malam.",
      createdAt: "2026-11-30T21:05:00+07:00",
    },
    {
      id: "l-aurora-line",
      name: "Aurora Line",
      truckId: "volvo-fh",
      creatorId: "c-nayla",
      pattern: "aurora",
      colorA: "#6d28d9",
      colorB: "#0e1a3a",
      accent: "#a5f3fc",
      password: "RLE-AURORA-220",
      note: "Gradasi ungu dan es yang tenang, cocok untuk rute panjang.",
      createdAt: "2026-12-01T08:45:00+07:00",
    },
    {
      id: "l-circuit-bloom",
      name: "Circuit Bloom",
      truckId: "daf-xf",
      creatorId: "c-bima",
      pattern: "circuit",
      colorA: "#8b5cf6",
      colorB: "#101a2e",
      accent: "#7dd3fc",
      password: "RLE-CIRCUIT-09",
      note: "Jalur sirkuit tipis dengan simpul biru dingin.",
      createdAt: "2026-12-02T19:10:00+07:00",
    },
    {
      id: "l-split-theory",
      name: "Split Theory",
      truckId: "mercedes-actros",
      creatorId: "c-kayla",
      pattern: "split",
      colorA: "#9333ea",
      colorB: "#1e0a33",
      accent: "#fde68a",
      password: "RLE-SPLIT-45",
      note: "Belahan diagonal dengan satu garis amber sebagai pemecah.",
      createdAt: "2026-12-03T13:30:00+07:00",
    },
    {
      id: "l-velocity-88",
      name: "Velocity 88",
      truckId: "ford-fmax",
      creatorId: "c-rans",
      pattern: "velocity",
      colorA: "#7e22ce",
      colorB: "#1a0a2e",
      accent: "#c4b5fd",
      password: "RLE-VELOCITY-88",
      note: "Garis horizontal dan chevron, dibuat untuk lorong cepat.",
      createdAt: "2026-12-04T17:00:00+07:00",
    },
    {
      id: "l-lavender-dusk",
      name: "Lavender Dusk",
      truckId: "scania-r",
      creatorId: "c-nayla",
      pattern: "aurora",
      colorA: "#c084fc",
      colorB: "#2e1065",
      accent: "#f5d0fe",
      password: "RLE-DUSK-21",
      note: "Versi lembut dari Aurora, memakai lavender senja.",
      createdAt: "2026-12-05T20:25:00+07:00",
    },
    {
      id: "l-ion-drift",
      name: "Ion Drift",
      truckId: "renault-t",
      creatorId: "c-aksa",
      pattern: "surge",
      colorA: "#8b5cf6",
      colorB: "#0b132b",
      accent: "#67e8f9",
      password: "",
      note: "Eksperimen warna dingin. Password belum dirilis admin.",
      createdAt: "2026-12-06T11:40:00+07:00",
    },
  ];

  var ACTIVITY = [
    { id: "a-1", type: "livery", text: "Ion Drift masuk ke koleksi, password belum diatur", at: "2026-12-06T11:40:00+07:00" },
    { id: "a-2", type: "livery", text: "Lavender Dusk ditambahkan oleh Nayla", at: "2026-12-05T20:25:00+07:00" },
    { id: "a-3", type: "livery", text: "Velocity 88 ditambahkan oleh Rans", at: "2026-12-04T17:00:00+07:00" },
    { id: "a-4", type: "creator", text: "Kayla bergabung sebagai moderator kru", at: "2026-12-03T15:00:00+07:00" },
    { id: "a-5", type: "branding", text: "Pola RLE Signature dipakai di trailer seluruh armada", at: "2026-12-01T09:00:00+07:00" },
  ];

  var DEFAULT_BRANDING = {
    logo: "",
    slogan: "#JAGANAMABAIK",
    discordInvite: "",
    adminUser: "admin",
    adminPass: "jaganamabaik",
  };

  window.RLEData = {
    TRUCKS: TRUCKS,
    CREATORS: CREATORS,
    LIVERIES: LIVERIES,
    ACTIVITY: ACTIVITY,
    DEFAULT_BRANDING: DEFAULT_BRANDING,
  };
})();
