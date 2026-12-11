// Renders the ESPR Smart TV illustration (public/products/illustrations/espr-*-smart-tv.webp) as vector art.
// Usage: node scripts/render-tv-illustration.js <out.webp>. Owner-approved interim art; see DESIGN_SYSTEM.md "Product imagery".
const sharp = require("sharp");
const W = 1600, H = 1200;
const sx = 170, sy = 230, sw = 1260, sh = 709; // screen 16:9
const bez = 14, chin = 22;
const waves = [
  // [path, gradient id, stroke width, opacity]
  ["M -60 520 C 220 300, 420 760, 700 520 S 1120 260, 1340 420", "g1", 150, 0.95],
  ["M -80 640 C 180 470, 460 860, 760 640 S 1160 380, 1360 560", "g2", 120, 0.9],
  ["M -60 380 C 240 180, 520 600, 820 380 S 1180 160, 1360 300", "g3", 110, 0.85],
  ["M -40 760 C 260 600, 520 900, 820 760 S 1200 560, 1360 700", "g4", 90, 0.85],
  ["M -60 250 C 260 80, 560 420, 860 240 S 1200 60, 1360 170", "g5", 70, 0.8],
  ["M -60 120 C 300 -20, 600 260, 900 110 S 1220 -40, 1360 60", "g2", 60, 0.55],
  ["M -60 860 C 260 740, 560 960, 860 860 S 1200 700, 1360 820", "g1", 80, 0.7],
  ["M 40 560 C 300 420, 520 700, 760 560 S 1100 380, 1300 480", "g6", 26, 0.9],
  ["M 0 430 C 260 280, 540 640, 800 440 S 1150 230, 1340 340", "g6", 14, 0.85],
];
const grads = {
  g1: ["#ff2d95", "#ff7a1a", "#ffd23f"],
  g2: ["#2f6bff", "#8a2be2", "#ff2d95"],
  g3: ["#00c6ff", "#3a7bd5", "#b44cff"],
  g4: ["#ff9a00", "#ff3d6e", "#7b2ff7"],
  g5: ["#7b2ff7", "#00d4ff", "#36f1cd"],
  g6: ["#ffffff", "#ffe9a8", "#ffffff"],
};
const defs = Object.entries(grads).map(([id, [a, b, c]]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join("");
const screen = `
  <svg x="${sx}" y="${sy}" width="${sw}" height="${sh}" viewBox="0 0 1280 720" preserveAspectRatio="none">
    <rect width="1280" height="720" fill="url(#bgScreen)"/>
    <g filter="url(#soft)">${waves.slice(0, 7).map(([d, g, w, o]) => `<path d="${d}" stroke="url(#${g})" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${o}"/>`).join("")}</g>
    <g filter="url(#glow)">${waves.slice(7).map(([d, g, w, o]) => `<path d="${d}" stroke="url(#${g})" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${o}"/>`).join("")}</g>
    <rect width="1280" height="720" fill="url(#vignette)"/>
    <path d="M 0 0 L 520 0 L 180 720 L 0 720 Z" fill="#ffffff" opacity="0.06"/>
  </svg>`;
const footY = sy + sh + bez + chin;
const foot = (x, dir) => `<path d="M ${x} ${footY - 6} L ${x + dir * 18} ${footY - 6} L ${x + dir * 120} ${footY + 70} L ${x + dir * 92} ${footY + 74} Z" fill="#14161c"/>
  <path d="M ${x} ${footY - 6} L ${x - dir * 70} ${footY + 64} L ${x - dir * 46} ${footY + 68} L ${x + dir * 12} ${footY - 6} Z" fill="#0d0f14"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs>${defs}
  <radialGradient id="bg" cx="0.5" cy="0.35" r="0.85"><stop offset="0" stop-color="#e8f3ff"/><stop offset="0.55" stop-color="#a9d1ff"/><stop offset="1" stop-color="#6fa8f5"/></radialGradient>
  <linearGradient id="bgScreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#140a3a"/><stop offset="1" stop-color="#05081c"/></linearGradient>
  <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></radialGradient>
  <linearGradient id="frame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f38"/><stop offset="0.5" stop-color="#121419"/><stop offset="1" stop-color="#1d2028"/></linearGradient>
  <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="shadow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<path d="M 0 ${H * 0.78} C ${W * 0.3} ${H * 0.72}, ${W * 0.7} ${H * 0.86}, ${W} ${H * 0.76} L ${W} ${H} L 0 ${H} Z" fill="#ffffff" opacity="0.28"/>
<ellipse cx="${W / 2}" cy="${footY + 74}" rx="640" ry="26" fill="#0b2a55" opacity="0.32" filter="url(#shadow)"/>
${foot(sx + 150, -1)}${foot(sx + sw - 150, 1)}
<rect x="${sx - bez}" y="${sy - bez}" width="${sw + 2 * bez}" height="${sh + 2 * bez + chin}" rx="10" fill="url(#frame)"/>
<rect x="${sx - bez + 2}" y="${sy - bez + 2}" width="${sw + 2 * bez - 4}" height="2" fill="#ffffff" opacity="0.18"/>
<rect x="${W / 2 - 34}" y="${sy + sh + bez + 6}" width="68" height="8" rx="4" fill="#3a3f4b"/>
${screen}
</svg>`;
sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(process.argv[2]).then((i) => console.log(i.width, i.height, i.size));
