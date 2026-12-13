/* =========================================================
   RLE truck renderer
   One hand-built cab-over rig, dressed by livery + brand.
   Inline SVG keeps the preview crisp and dependency free.
   ========================================================= */

(function () {
  "use strict";

  var PATTERNS = {
    surge: "Violet Surge",
    claw: "Night Claw",
    aurora: "Aurora Line",
    circuit: "Circuit Bloom",
    split: "Split Theory",
    velocity: "Velocity 88",
  };

  var seq = 0;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function patternMarkup(pattern, colors, box) {
    var x = box.x;
    var y = box.y;
    var w = box.w;
    var h = box.h;
    var a = colors.colorA;
    var b = colors.colorB;
    var c = colors.accent;
    var out = "";

    if (pattern === "claw") {
      out += '<path d="M ' + (x - 10) + " " + (y + h - 6) + " C " + (x + 90) + " " + (y + 84) + ", " + (x + 150) + " " + (y + 30) + ", " + (x + 240) + " " + (y - 20) + '" fill="none" stroke="' + c + '" stroke-width="26" stroke-linecap="round" opacity=".7"/>';
      out += '<path d="M ' + (x + 66) + " " + (y + h + 8) + " C " + (x + 168) + " " + (y + 92) + ", " + (x + 224) + " " + (y + 36) + ", " + (x + 316) + " " + (y - 18) + '" fill="none" stroke="' + a + '" stroke-width="18" stroke-linecap="round" opacity=".55"/>';
      out += '<path d="M ' + (x + 150) + " " + (y + h + 8) + " C " + (x + 248) + " " + (y + 100) + ", " + (x + 300) + " " + (y + 42) + ", " + (x + 390) + " " + (y - 18) + '" fill="none" stroke="' + b + '" stroke-width="30" stroke-linecap="round" opacity=".6"/>';
      out += '<rect x="' + (x + w - 108) + '" y="' + y + '" width="108" height="' + h + '" fill="#0a0514" opacity=".2"/>';
    } else if (pattern === "aurora") {
      out += '<path d="M ' + x + " " + (y + 96) + " C " + (x + 110) + " " + (y + 22) + ", " + (x + 178) + " " + (y + 164) + ", " + (x + 304) + " " + (y + 72) + " S " + (x + 430) + " " + (y + 28) + ", " + (x + w) + " " + (y + 88) + ' L ' + (x + w) + " " + (y + h) + " L " + x + " " + (y + h) + ' Z" fill="' + b + '" opacity=".42"/>';
      out += '<path d="M ' + x + " " + (y + 132) + " C " + (x + 108) + " " + (y + 64) + ", " + (x + 200) + " " + (y + 196) + ", " + (x + 322) + " " + (y + 108) + " S " + (x + 428) + " " + (y + 54) + ", " + (x + w) + " " + (y + 126) + '" fill="none" stroke="' + c + '" stroke-width="2.5" opacity=".8"/>';
      out += '<path d="M ' + x + " " + (y + 162) + " C " + (x + 98) + " " + (y + 98) + ", " + (x + 218) + " " + (y + 212) + ", " + (x + 334) + " " + (y + 128) + '" fill="none" stroke="' + a + '" stroke-width="14" opacity=".3"/>';
      out += '<circle cx="' + (x + 358) + '" cy="' + (y + 52) + '" r="3" fill="' + c + '" opacity=".7"/>';
      out += '<circle cx="' + (x + 286) + '" cy="' + (y + 36) + '" r="1.8" fill="#fff" opacity=".55"/>';
    } else if (pattern === "circuit") {
      out += '<path d="M ' + (x + w - 150) + " " + y + ' V ' + (y + 48) + " L " + (x + w - 96) + " " + (y + 92) + ' V ' + (y + h) + ' H ' + (x + w) + ' V ' + y + ' Z" fill="' + b + '" opacity=".55"/>';
      out += '<g fill="none" stroke="' + c + '" stroke-width="1.4" opacity=".65">';
      out += '<path d="M ' + (x + 34) + " " + (y + 46) + " H " + (x + 150) + " L " + (x + 184) + " " + (y + 80) + " H " + (x + 262) + " L " + (x + 300) + " " + (y + 118) + " H " + (x + 360) + '"/>';
      out += '<path d="M ' + (x + 70) + " " + (y + 172) + " H " + (x + 164) + " L " + (x + 200) + " " + (y + 136) + " H " + (x + 286) + '"/>';
      out += '<path d="M ' + (x + 330) + " " + (y + 30) + " V " + (y + 62) + " L " + (x + 366) + " " + (y + 98) + '"/>';
      out += "</g>";
      [[34, 46], [150, 46], [184, 80], [262, 80], [300, 118], [70, 172], [164, 172], [200, 136], [330, 30], [366, 98]].forEach(function (node) {
        out += '<circle cx="' + (x + node[0]) + '" cy="' + (y + node[1]) + '" r="3.2" fill="' + c + '" opacity=".85"/>';
      });
    } else if (pattern === "split") {
      out += '<path d="M ' + (x + 196) + " " + y + " H " + (x + w) + " V " + (y + h) + " H " + (x + 46) + ' Z" fill="' + b + '" opacity=".62"/>';
      out += '<path d="M ' + (x + 238) + " " + y + " H " + (x + 296) + " L " + (x + 108) + " " + (y + h) + " H " + (x + 50) + ' Z" fill="' + c + '" opacity=".8"/>';
      out += '<path d="M ' + (x + 316) + " " + y + " H " + (x + 322) + " L " + (x + 142) + " " + (y + h) + " H " + (x + 136) + ' Z" fill="#fff" opacity=".25"/>';
      out += '<rect x="' + (x + w - 34) + '" y="' + (y + 20) + '" width="14" height="' + (h - 40) + '" fill="' + a + '" opacity=".35"/>';
    } else if (pattern === "velocity") {
      out += '<g opacity=".65">';
      out += '<rect x="' + (x + 40) + '" y="' + (y + 38) + '" width="318" height="7" rx="3.5" fill="' + c + '" opacity=".55"/>';
      out += '<rect x="' + (x + 112) + '" y="' + (y + 58) + '" width="246" height="3" rx="1.5" fill="' + c + '" opacity=".35"/>';
      out += '<rect x="' + (x + 28) + '" y="' + (y + 112) + '" width="120" height="5" rx="2.5" fill="#fff" opacity=".35"/>';
      out += '<rect x="' + (x + 202) + '" y="' + (y + 150) + '" width="212" height="9" rx="4.5" fill="' + a + '" opacity=".45"/>';
      out += "</g>";
      out += '<path d="M ' + (x + 322) + " " + (y + 72) + " L " + (x + 380) + " " + (y + 104) + " L " + (x + 322) + " " + (y + 136) + '" fill="none" stroke="' + c + '" stroke-width="10" stroke-linejoin="round" opacity=".75"/>';
      out += '<path d="M ' + (x + 384) + " " + (y + 72) + " L " + (x + 442) + " " + (y + 104) + " L " + (x + 384) + " " + (y + 136) + '" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" opacity=".3"/>';
    } else {
      /* surge: diagonal ribbons, the default signature */
      out += '<path d="M ' + (x - 20) + " " + (y + h + 20) + " L " + (x + 168) + " " + (y - 20) + " L " + (x + 266) + " " + (y - 20) + " L " + (x + 78) + " " + (y + h + 20) + ' Z" fill="' + b + '" opacity=".5"/>';
      out += '<path d="M ' + (x + 100) + " " + (y + h + 20) + " L " + (x + 300) + " " + (y - 20) + " L " + (x + 326) + " " + (y - 20) + " L " + (x + 126) + " " + (y + h + 20) + ' Z" fill="' + c + '" opacity=".55"/>';
      out += '<path d="M ' + (x + 134) + " " + (y + h + 20) + " L " + (x + 334) + " " + (y - 20) + '" stroke="#fff" stroke-width="2" opacity=".3"/>';
      out += '<path d="M ' + (x + 290) + " " + (y + h + 20) + " L " + (x + 430) + " " + (y + 40) + " L " + (x + 452) + " " + (y + 40) + " L " + (x + 312) + " " + (y + h + 20) + ' Z" fill="' + a + '" opacity=".22"/>';
    }

    /* brand motif: three speed slashes, repeated across every livery */
    out += '<g opacity=".8" stroke="' + c + '" stroke-width="4" stroke-linecap="round">';
    out += '<path d="M ' + (x + w - 88) + " " + (y + h - 22) + ' l 14 -18"/>';
    out += '<path d="M ' + (x + w - 76) + " " + (y + h - 22) + ' l 14 -18"/>';
    out += '<path d="M ' + (x + w - 64) + " " + (y + h - 22) + ' l 14 -18"/>';
    out += "</g>";

    return out;
  }

  function wheel(cx, cy, r, id) {
    var spokes = "";
    for (var i = 0; i < 6; i += 1) {
      var angle = (Math.PI * 2 * i) / 6;
      var x1 = cx + Math.cos(angle) * 5;
      var y1 = cy + Math.sin(angle) * 5;
      var x2 = cx + Math.cos(angle) * (r - 10);
      var y2 = cy + Math.sin(angle) * (r - 10);
      spokes += '<path d="M ' + x1.toFixed(1) + " " + y1.toFixed(1) + " L " + x2.toFixed(1) + " " + y2.toFixed(1) + '" stroke="#2a1b40" stroke-width="3.5" stroke-linecap="round"/>';
    }
    return (
      '<g class="truck-wheel">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#08050d"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 2) + '" fill="none" stroke="#241635" stroke-width="2"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 8) + '" fill="url(#rim' + id + ')" stroke="#0b0712" stroke-width="2"/>' +
      spokes +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 19) + '" fill="#140b22" stroke="' + (r > 30 ? "#6d28d9" : "#4c2f72") + '" stroke-width="2"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="#c9a5ff"/>' +
      "</g>"
    );
  }

  function build(truck, livery, options) {
    var opts = options || {};
    var id = "rle" + (++seq);
    var colors = {
      colorA: (livery && livery.colorA) || "#7c3aed",
      colorB: (livery && livery.colorB) || "#1b0b33",
      accent: (livery && livery.accent) || "#e9d5ff",
    };
    var roofY = (truck && truck.roofY) || 50;
    var pattern = (livery && livery.pattern) || "surge";
    var brand = (truck && truck.brand) || "RLE";
    var model = (truck && truck.model) || "Fleet";
    var name = (livery && livery.name) || "RLE Signature";
    var handle = (opts.creatorHandle || "").replace(/^@/, "");
    var body = { x: 28, y: 76, w: 444, h: 152 };
    var label = truck ? truck.brand + " " + truck.model : "Truk RLE";
    var desc = "Truk " + label + " dengan livery " + name;

    var svg = [];
    svg.push(
      '<svg class="truck-svg" viewBox="0 0 760 340" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(desc) + '">'
    );

    svg.push(
      "<defs>" +
        '<linearGradient id="base' + id + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="' + colors.colorA + '"/>' +
        '<stop offset=".52" stop-color="' + colors.colorB + '"/>' +
        '<stop offset="1" stop-color="#0b0515"/>' +
        "</linearGradient>" +
        '<linearGradient id="cab' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + colors.colorB + '"/>' +
        '<stop offset=".55" stop-color="#160b25"/>' +
        '<stop offset="1" stop-color="#090511"/>' +
        "</linearGradient>" +
        '<linearGradient id="glass' + id + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#b8d4f5" stop-opacity=".52"/>' +
        '<stop offset=".42" stop-color="#47618a" stop-opacity=".32"/>' +
        '<stop offset="1" stop-color="#0a1020" stop-opacity=".9"/>' +
        "</linearGradient>" +
        '<linearGradient id="rim' + id + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#e9e1f5"/>' +
        '<stop offset=".34" stop-color="#9b89b1"/>' +
        '<stop offset=".7" stop-color="#4a3664"/>' +
        '<stop offset="1" stop-color="#aa98c0"/>' +
        "</linearGradient>" +
        '<linearGradient id="chrome' + id + '" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#6d5b83"/>' +
        '<stop offset=".28" stop-color="#f3edff"/>' +
        '<stop offset=".52" stop-color="#9b89b1"/>' +
        '<stop offset=".78" stop-color="#e6dcf5"/>' +
        '<stop offset="1" stop-color="#4f3c6a"/>' +
        "</linearGradient>" +
        '<linearGradient id="shade' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#08040f" stop-opacity="0"/>' +
        '<stop offset="1" stop-color="#08040f" stop-opacity=".48"/>' +
        "</linearGradient>" +
        '<radialGradient id="glow' + id + '" cx=".5" cy=".5" r=".5">' +
        '<stop offset="0" stop-color="' + colors.colorA + '" stop-opacity=".5"/>' +
        '<stop offset="1" stop-color="' + colors.colorA + '" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<clipPath id="trailerclip' + id + '"><rect x="' + body.x + '" y="' + body.y + '" width="' + body.w + '" height="' + body.h + '" rx="10"/></clipPath>' +
        '<clipPath id="cabclip' + id + '"><path d="M 500 ' + roofY + " H 676 Q 702 " + roofY + " 707 " + (roofY + 22) + " L 712 " + (roofY + 42) + " V 240 H 500 Z\"/></clipPath>" +
        "</defs>"
    );

    /* ground + brand glow */
    svg.push('<ellipse cx="382" cy="308" rx="326" ry="18" fill="url(#glow' + id + ')"/>');
    svg.push('<ellipse cx="382" cy="306" rx="300" ry="8" fill="#000" opacity=".38"/>');

    /* ---------------- trailer ---------------- */
    svg.push('<g class="truck-trailer">');
    svg.push(
      '<rect x="' + body.x + '" y="' + body.y + '" width="' + body.w + '" height="' + body.h + '" rx="10" fill="url(#base' + id + ')"/>'
    );
    svg.push('<g clip-path="url(#trailerclip' + id + ')">');
    svg.push(patternMarkup(pattern, colors, body));
    svg.push('<rect x="28" y="76" width="444" height="152" fill="url(#shade' + id + ')" opacity=".55"/>');
    /* panel seams */
    svg.push('<path d="M 332 78 V 226 M 412 78 V 226" stroke="#08040f" stroke-opacity=".22" stroke-width="2"/>');
    svg.push('<path d="M 30 222 H 470" stroke="#fff" stroke-opacity=".16"/>');
    /* copy */
    svg.push(
      '<text x="48" y="103" fill="#fff" fill-opacity=".82" font-family="Manrope, Segoe UI, sans-serif" font-size="8" font-weight="800" letter-spacing="2.1">RANS LOGISTIK EUROPE</text>'
    );
    svg.push(
      '<text x="45" y="182" fill="#fff" font-family="Anton, Arial Narrow, sans-serif" font-size="74" letter-spacing="1" paint-order="stroke" stroke="#0b0515" stroke-opacity=".22" stroke-width="2">RLE</text>'
    );
    svg.push(
      '<text x="48" y="204" fill="' + colors.accent + '" font-family="Manrope, Segoe UI, sans-serif" font-size="9.5" font-weight="800" letter-spacing="1.5">#JAGANAMABAIK</text>'
    );
    svg.push(
      '<text x="452" y="100" text-anchor="end" fill="#fff" fill-opacity=".78" font-family="Manrope, Segoe UI, sans-serif" font-size="8" font-weight="800" letter-spacing="1.2">' + esc(name.toUpperCase()) + "</text>"
    );
    if (handle) {
      svg.push(
        '<text x="452" y="204" text-anchor="end" fill="#fff" fill-opacity=".62" font-family="Manrope, Segoe UI, sans-serif" font-size="7.5" font-weight="700" letter-spacing=".8">@' + esc(handle) + "</text>"
      );
    }
    /* rear light + reflectors */
    svg.push('<rect x="31" y="88" width="5" height="22" rx="2.5" fill="#ff7c8e" opacity=".9"/>');
    svg.push('<rect x="31" y="196" width="5" height="10" rx="2" fill="#ffbf6b" opacity=".55"/>');
    svg.push('<rect x="42" y="236" width="150" height="7" rx="3" fill="#0b0712" stroke="#3a2454" stroke-width="1"/>');
    svg.push("</g>");
    /* outline */
    svg.push('<rect x="' + body.x + '" y="' + body.y + '" width="' + body.w + '" height="' + body.h + '" rx="10" fill="none" stroke="#e9d5ff" stroke-opacity=".18"/>');
    svg.push("</g>");

    /* landing gear */
    svg.push('<g class="truck-gear">' +
      '<path d="M 428 226 V 268 M 448 226 V 268" stroke="#2a1a3f" stroke-width="5"/>' +
      '<path d="M 420 268 H 438 M 440 268 H 458" stroke="#5d4a75" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M 424 238 H 452" stroke="#4a3466" stroke-width="3"/>' +
      "</g>");

    /* trailer wheels */
    svg.push(wheel(96, 266, 29, id));
    svg.push(wheel(152, 266, 29, id));

    /* coupling + chassis */
    svg.push('<path d="M 452 238 H 538" stroke="#241635" stroke-width="12"/>');
    svg.push('<path d="M 462 234 H 516" stroke="#5b457a" stroke-width="4" stroke-linecap="round"/>');
    svg.push('<path d="M 478 246 H 716" stroke="#0a0610" stroke-width="10"/>');

    /* exhaust stack behind cab */
    svg.push('<g class="truck-stack">');
    svg.push('<rect x="486" y="' + (roofY + 2) + '" width="11" height="' + (250 - roofY) + '" rx="5" fill="url(#chrome' + id + ')"/>');
    svg.push('<rect x="484" y="' + (roofY + 44) + '" width="15" height="5" rx="2" fill="#241635"/>');
    svg.push('<rect x="484" y="' + (roofY + 92) + '" width="15" height="5" rx="2" fill="#241635"/>');
    svg.push("</g>");

    /* ---------------- cab ---------------- */
    svg.push('<g class="truck-cab">');
    /* roof fairing */
    svg.push('<path d="M 508 ' + (roofY - 11) + " H 682 Q 698 " + (roofY - 11) + " 703 " + (roofY + 1) + ' L 700 ' + (roofY + 8) + ' H 508 Z" fill="' + colors.colorB + '" opacity=".9"/>');
    svg.push('<path d="M 508 ' + (roofY - 11) + " H 682" + '" stroke="' + colors.accent + '" stroke-opacity=".3" stroke-width="2"/>');
    /* body */
    svg.push('<path d="M 500 ' + roofY + " H 676 Q 702 " + roofY + " 707 " + (roofY + 22) + " L 712 " + (roofY + 42) + ' V 240 H 500 Z" fill="url(#cab' + id + ')"/>');
    /* livery sweep on cab */
    svg.push('<g clip-path="url(#cabclip' + id + ')">');
    svg.push('<path d="M 500 150 L 712 96 V 148 L 500 202 Z" fill="' + colors.colorA + '" opacity=".88"/>');
    svg.push('<path d="M 500 160 L 712 106" stroke="' + colors.accent + '" stroke-width="3" opacity=".7"/>');
    svg.push('<path d="M 500 196 L 712 142 V 162 L 500 216 Z" fill="' + colors.colorB + '" opacity=".75"/>');
    svg.push('<g opacity=".55" stroke="' + colors.accent + '" stroke-width="3" stroke-linecap="round">' +
      '<path d="M 640 218 l 12 -16"/><path d="M 651 218 l 12 -16"/><path d="M 662 218 l 12 -16"/>' +
      "</g>");
    svg.push("</g>");

    /* windows */
    svg.push('<path d="M 646 ' + (roofY + 28) + " H 693 Q 702 " + (roofY + 28) + " 704 " + (roofY + 37) + " V " + (roofY + 94) + ' H 646 Z" fill="url(#glass' + id + ')" stroke="#c9a5ff" stroke-opacity=".24"/>');
    svg.push('<path d="M 651 ' + (roofY + 34) + " H 692 L 698 " + (roofY + 48) + ' H 651 Z" fill="#fff" opacity=".1"/>');
    svg.push('<rect x="552" y="' + (roofY + 29) + '" width="66" height="52" rx="9" fill="url(#glass' + id + ')" stroke="#c9a5ff" stroke-opacity=".2"/>');
    svg.push('<path d="M 558 ' + (roofY + 35) + " H 608 L 600 " + (roofY + 55) + ' H 558 Z" fill="#fff" opacity=".08"/>');
    svg.push('<path d="M 630 ' + (roofY + 18) + " V 218" + '" stroke="#0a0514" stroke-opacity=".55" stroke-width="2"/>');
    svg.push('<path d="M 518 92 Q 510 130 510 208" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"/>');

    /* door handle + brand plate */
    svg.push('<rect x="612" y="' + (roofY + 112) + '" width="15" height="4" rx="2" fill="#cbb8e4" opacity=".65"/>');
    svg.push('<rect x="548" y="' + (roofY + 92) + '" width="78" height="21" rx="4" fill="#0a0514" fill-opacity=".55" stroke="' + colors.accent + '" stroke-opacity=".24"/>');
    svg.push('<text x="587" y="' + (roofY + 106) + '" text-anchor="middle" fill="' + colors.accent + '" font-family="Manrope, Segoe UI, sans-serif" font-size="8" font-weight="800" letter-spacing="1.8">' + esc(brand.toUpperCase()) + "</text>");

    /* mirror */
    svg.push('<path d="M 708 ' + (roofY + 42) + " H 730" + '" stroke="#5d4a75" stroke-width="3" stroke-linecap="round"/>');
    svg.push('<rect x="727" y="' + (roofY + 38) + '" width="8" height="24" rx="4" fill="#1a0f2b" stroke="#8d74ad" stroke-width="1.2"/>');
    svg.push('<path d="M 729 ' + (roofY + 42) + " H 733" + '" stroke="#d8c7ee" stroke-opacity=".5"/>');

    /* axle arches + side skirt */
    svg.push('<path d="M 500 240 H 712" stroke="#7c3aed" stroke-opacity=".5" stroke-width="2"/>');
    svg.push('<rect x="566" y="230" width="70" height="12" rx="4" fill="' + colors.colorB + '" opacity=".95"/>');

    /* bumper + lights */
    svg.push('<rect x="700" y="202" width="32" height="40" rx="9" fill="#160c22" stroke="#4d356d"/>');
    svg.push('<rect x="712" y="210" width="15" height="8" rx="3" fill="#f4f0ff" opacity=".9"/>');
    svg.push('<rect x="712" y="226" width="15" height="5" rx="2.5" fill="#ffb45c" opacity=".8"/>');
    svg.push('<path d="M 703 90 V 198" stroke="#c9a5ff" stroke-opacity=".18" stroke-width="2"/>');

    /* fuel tank */
    svg.push('<rect x="578" y="236" width="56" height="25" rx="12.5" fill="url(#chrome' + id + ')" opacity=".86"/>');
    svg.push('<rect x="589" y="234" width="5" height="29" rx="2" fill="#241635" opacity=".7"/>');
    svg.push('<rect x="618" y="234" width="5" height="29" rx="2" fill="#241635" opacity=".7"/>');

    /* roof marker lights */
    svg.push('<g fill="#ffcf8a" opacity=".9">' +
      '<rect x="670" y="' + (roofY - 8) + '" width="7" height="3" rx="1.5"/>' +
      '<rect x="683" y="' + (roofY - 8) + '" width="7" height="3" rx="1.5"/>' +
      '<rect x="696" y="' + (roofY - 8) + '" width="7" height="3" rx="1.5"/>' +
      "</g>");
    svg.push("</g>");

    /* wheels (front pair + rear) */
    svg.push(wheel(528, 270, 32, id));
    svg.push(wheel(662, 270, 32, id));

    svg.push("</svg>");
    return svg.join("");
  }

  function photo(truck, livery, options) {
    if (!truck) return "";
    var opts = options || {};
    var src = truck.photo || "assets/img/trucks/" + truck.id + ".jpg";
    var label = truck.full || [truck.brand, truck.model].filter(Boolean).join(" ");
    var liveryName = (livery && livery.name) || "RLE Signature";
    var alt = opts.alt != null ? opts.alt : "Foto unit " + label + " untuk livery " + liveryName;
    var tag = opts.tag
      ? '<span class="truck-photo-tag"><span>' +
        esc(truck.brand || "RLE") +
        "</span><strong>" +
        esc(truck.model || "") +
        "</strong></span>"
      : "";
    return (
      '<span class="truck-photo' +
      (opts.className ? " " + opts.className : "") +
      '" role="img" aria-label="' +
      esc(alt) +
      '">' +
      '<img class="truck-photo-img" src="' +
      esc(src) +
      '" alt="" width="1920" height="893" loading="' +
      (opts.eager ? "eager" : "lazy") +
      '" decoding="async">' +
      '<span class="truck-photo-shade" aria-hidden="true"></span>' +
      tag +
      "</span>"
    );
  }

  function imageFrame(src, alt, options) {
    var opts = options || {};
    return (
      '<span class="truck-photo livery-image' +
      (opts.className ? " " + opts.className : "") +
      '" role="img" aria-label="' +
      esc(alt) +
      '">' +
      '<img class="truck-photo-img" src="' +
      esc(src) +
      '" alt="" width="1600" height="900" loading="' +
      (opts.eager ? "eager" : "lazy") +
      '" decoding="async">' +
      "</span>"
    );
  }

  function preview(livery, truck, options) {
    if (!livery || !livery.previewImage) return "";
    var label = truck ? truck.full : "";
    return imageFrame(
      livery.previewImage,
      "Gambar livery " + livery.name + (label ? " di " + label : ""),
      options
    );
  }

  function patternArt(livery, options) {
    if (!livery || !livery.patternImage) return "";
    var opts = options || {};
    return (
      '<span class="livery-pattern' +
      (opts.className ? " " + opts.className : "") +
      '" role="img" aria-label="Gambar pola livery ' +
      esc(livery.name) +
      '">' +
      '<img src="' +
      esc(livery.patternImage) +
      '" alt="" loading="' +
      (opts.eager ? "eager" : "lazy") +
      '" decoding="async">' +
      "</span>"
    );
  }

  function swatch(livery) {
    var id = "sw" + (++seq);
    var colors = {
      colorA: (livery && livery.colorA) || "#7c3aed",
      colorB: (livery && livery.colorB) || "#1b0b33",
      accent: (livery && livery.accent) || "#e9d5ff",
    };
    var pattern = (livery && livery.pattern) || "surge";
    var name = (livery && livery.name) || "RLE Signature";
    return (
      '<svg class="livery-swatch-svg" viewBox="0 0 480 152" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      esc("Skema pola " + name) +
      '">' +
      "<defs>" +
      '<linearGradient id="' +
      id +
      '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' +
      colors.colorA +
      '"/>' +
      '<stop offset="1" stop-color="' +
      colors.colorB +
      '"/>' +
      "</linearGradient>" +
      "</defs>" +
      '<rect width="480" height="152" fill="url(#' +
      id +
      ')"/>' +
      patternMarkup(pattern, colors, { x: 0, y: 0, w: 480, h: 152 }) +
      "</svg>"
    );
  }

  window.RLETruck = {
    build: build,
    photo: photo,
    preview: preview,
    patternArt: patternArt,
    swatch: swatch,
    patterns: PATTERNS,
  };
})();
