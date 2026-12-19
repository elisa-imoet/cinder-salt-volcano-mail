// render.js — pseudo-3D chase view: sky, glittering sea, layered islands (volcano, harbour,
// lighthouse, terraces), runways with PAPI lights, glowing rings, clouds, birds, particles.
import { ISLANDS, CLOUDS, BIRDS, SKIES, seeded } from './world.js';

export const FOCAL = 920, VEX = 2.05; // vertical exaggeration so islands read as terrain, not pancakes
export function makeProjector(p, W, H) {
  const sinH = Math.sin(p.hdg), cosH = Math.cos(p.hdg);
  const horizon = H * 0.455 + p.pitch * 210;
  const camAlt = p.alt + 62;
  return {
    horizon,
    project(x, z, altFt = 0) {
      const dx = x - p.x, dz = z - p.z;
      const fwd = dx * sinH + dz * cosH, right = dx * cosH - dz * sinH;
      if (fwd < 40) return null;
      const scale = FOCAL / fwd;
      return { x: W / 2 + right * scale, y: horizon + ((camAlt - altFt) / 3.28084) * scale * VEX, scale, fwd, right };
    },
    bearingTo(x, z) { return Math.atan2(x - p.x, z - p.z); },
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function drawSkySea(ctx, W, H, p, skyName, time, proj) {
  const sky = SKIES[skyName], horizon = proj.horizon;
  const g = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(-W * 0.3, -H * 0.3, W * 1.6, horizon + H * 0.3);
  // Sun (or moon) low and warm, drifting with heading so turns feel real.
  const sunBearing = 2.35, rel = ((sunBearing - p.hdg + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const sunX = W / 2 + rel * W * 0.62, sunY = horizon - H * (skyName === 'noon' ? 0.30 : 0.115);
  if (Math.abs(rel) < 1.5) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 300);
    glow.addColorStop(0, sky.sun); glow.addColorStop(0.18, skyName === 'night' ? 'rgba(200,210,255,0.35)' : 'rgba(255,190,110,0.55)'); glow.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 300, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.sun; ctx.beginPath(); ctx.arc(sunX, sunY, skyName === 'night' ? 26 : 38, 0, Math.PI * 2); ctx.fill();
  }
  if (sky.dark > 0.3) { // stars fade in at dusk
    const rnd = seeded(9); ctx.fillStyle = '#fff';
    for (let i = 0; i < 130; i++) { const x = rnd() * W * 1.4 - W * 0.2, y = rnd() * horizon * 0.85; ctx.globalAlpha = sky.dark * (0.35 + rnd() * 0.65); ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
  }
  // Sea with a warm glitter path under the sun.
  const sea = ctx.createLinearGradient(0, horizon, 0, H * 1.25);
  sea.addColorStop(0, sky.sea2); sea.addColorStop(0.25, sky.sea1); sea.addColorStop(1, sky.dark > 0.4 ? '#061426' : '#0d4a66');
  ctx.fillStyle = sea; ctx.fillRect(-W * 0.3, horizon, W * 1.6, H * 1.3);
  const rnd = seeded(4242);
  for (let i = 0; i < 240; i++) {
    const gx = Math.floor((p.x + (rnd() - 0.5) * 22000) / 260) * 260 + (i % 7) * 31;
    const gz = Math.floor((p.z + (rnd() - 0.5) * 22000) / 260) * 260 + (i % 5) * 47;
    const pt = proj.project(gx, gz, 0); if (!pt || pt.y > H * 1.05) continue;
    const nearSun = clamp(1 - Math.abs(pt.x - sunX) / (W * 0.42), 0, 1);
    const tw = 0.5 + 0.5 * Math.sin(time * 2.6 + i * 1.7);
    ctx.strokeStyle = nearSun > 0.45 && sky.dark < 0.7
      ? `rgba(255,${190 + Math.floor(tw * 50)},120,${0.25 + nearSun * 0.55 * tw})`
      : `rgba(210,240,255,${0.10 + tw * 0.20})`;
    ctx.lineWidth = clamp(pt.scale * 3.2, 1, 3.4);
    const len = clamp(pt.scale * 90, 5, 64);
    ctx.beginPath(); ctx.moveTo(pt.x - len / 2, pt.y); ctx.lineTo(pt.x + len / 2, pt.y); ctx.stroke();
  }
  return { sky, sunX };
}

function ellipse(ctx, x, y, rx, ry, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); ctx.fill(); }

function drawPalm(ctx, x, y, s, lean, dark) {
  ctx.strokeStyle = dark ? '#2a2018' : '#6e4a26'; ctx.lineWidth = Math.max(1.4, s * 0.09); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * s * 0.3, y - s * 0.6, x + lean * s * 0.55, y - s); ctx.stroke();
  const tx = x + lean * s * 0.55, ty = y - s;
  ctx.strokeStyle = dark ? '#17351f' : '#2e7d46'; ctx.lineWidth = Math.max(1.4, s * 0.08);
  for (let i = 0; i < 6; i++) { const a = -0.3 - i * 0.52; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * s * 0.55, ty + Math.sin(a) * s * 0.4 - s * 0.18, tx + Math.cos(a) * s * 0.85, ty + Math.sin(a) * s * 0.55 + s * 0.22); ctx.stroke(); }
}
function drawHouse(ctx, x, y, s, rnd, dark) {
  const w = s * (0.9 + rnd() * 0.7), h = s * (0.62 + rnd() * 0.5);
  const walls = ['#fff1dc', '#ffd9b0', '#f7c8a0', '#eaf2ff', '#ffe3ec'][Math.floor(rnd() * 5)];
  ctx.fillStyle = dark ? '#4a3a44' : walls; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = dark ? '#33222e' : ['#c73e1d', '#e85d17', '#a83212', '#7a4a8a'][Math.floor(rnd() * 4)];
  ctx.beginPath(); ctx.moveTo(x - w * 0.62, y - h); ctx.lineTo(x, y - h - s * 0.42); ctx.lineTo(x + w * 0.62, y - h); ctx.closePath(); ctx.fill();
  if (dark || rnd() > 0.5) { ctx.fillStyle = 'rgba(255,205,110,0.95)'; ctx.fillRect(x - w * 0.22, y - h * 0.68, Math.max(2, s * 0.14), Math.max(2, s * 0.16)); ctx.fillRect(x + w * 0.1, y - h * 0.68, Math.max(2, s * 0.14), Math.max(2, s * 0.16)); }
}

export function drawIslands(ctx, W, H, p, sky, time, proj, litBeacons) {
  const items = ISLANDS.map((isl) => ({ isl, pt: proj.project(isl.x, isl.z, 0), d: Math.hypot(isl.x - p.x, isl.z - p.z) }))
    .filter((i) => i.pt && i.d < 34000).sort((a, b) => b.d - a.d);
  const dark = sky.dark > 0.35;
  for (const { isl, pt } of items) {
    const rx = Math.min(640, isl.r * pt.scale * 0.60), squash = 0.26;
    const topY = pt.y - (isl.h / 3.28084) * pt.scale * VEX * 0.62;
    // Foam ring + beach + green dome in stacked layers.
    ellipse(ctx, pt.x, pt.y + rx * squash * 0.16, rx * 1.05, rx * squash * 1.05, 'rgba(240,252,255,0.55)');
    ellipse(ctx, pt.x, pt.y, rx, rx * squash, dark ? '#5a4a3a' : '#f2d49b');
    const greens = dark ? ['#1d3a2a', '#24452f', '#2c5236'] : ['#3f9152', '#4fae5e', '#67c46e'];
    for (let layer = 0; layer < 3; layer++) {
      const t = layer / 3, ly = pt.y - (pt.y - topY) * t * 0.82, lr = rx * (0.93 - t * 0.34);
      ellipse(ctx, pt.x, ly, lr, lr * squash * (1 - t * 0.25), greens[layer]);
    }
    // Sunlit slope highlight.
    ctx.fillStyle = dark ? 'rgba(255,150,90,0.10)' : 'rgba(255,236,180,0.20)';
    ctx.beginPath(); ctx.ellipse(pt.x + rx * 0.3, (pt.y + topY) / 2, rx * 0.42, rx * squash * 0.9, -0.25, 0, Math.PI * 2); ctx.fill();
    const rnd = seeded(isl.x * 7 + isl.z + 1000);
    if (isl.kind !== 'volcano') { // patchwork fields so the dome never reads as a flat disc
      const patchCols = dark ? ['rgba(70,90,50,0.35)','rgba(110,90,50,0.3)','rgba(40,70,45,0.4)'] : ['rgba(150,205,90,0.5)','rgba(235,205,110,0.45)','rgba(90,175,95,0.5)','rgba(245,180,110,0.4)'];
      for (let i = 0; i < 12; i++) {
        const a = rnd() * Math.PI * 2, rr = rnd() * rx * 0.72;
        ellipse(ctx, pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr * squash - (1 - rr / rx) * (pt.y - topY) * 0.5, rx * (0.13 + rnd() * 0.16), rx * squash * (0.13 + rnd() * 0.16), patchCols[i % 4]);
      }
    }
    if (isl.kind === 'volcano') drawVolcano(ctx, isl, pt, rx, topY, time, dark);
    if (isl.kind === 'terraces') {
      const cols = dark ? ['#2c5236', '#3a5a2e', '#54452a'] : ['#7ec850', '#a8d84e', '#e8c85a'];
      for (let i = 0; i < 5; i++) { const t = i / 5; ctx.strokeStyle = cols[i % 3]; ctx.lineWidth = Math.max(2, rx * 0.045); ctx.beginPath(); ctx.ellipse(pt.x, pt.y - (pt.y - topY) * t * 0.8, rx * (0.88 - t * 0.4), rx * squash * (0.88 - t * 0.4), 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke(); }
    }
    // Settlements, palms, boats scale with island size on screen.
    const detail = clamp(rx / 330, 0, 1.6);
    if (detail > 0.16 && isl.kind !== 'volcano') {
      const houses = isl.kind === 'harbour' ? 26 : isl.kind === 'home' ? 15 : 8;
      for (let i = 0; i < houses; i++) {
        const a = rnd() * Math.PI * 2, rr = (0.25 + rnd() * 0.6) * rx;
        const hx = pt.x + Math.cos(a) * rr, hy = pt.y + Math.sin(a) * rr * squash - (1 - rr / rx) * (pt.y - topY) * 0.55;
        drawHouse(ctx, hx, hy, clamp(rx * 0.075, 5, 21), rnd, dark);
      }
      if (isl.kind === 'harbour' || isl.kind === 'home') { // church / control tower
        const tx = pt.x + Math.min(rx, 320) * 0.18, ty = pt.y - (pt.y - topY) * 0.42, trx = Math.min(rx, 300);
        ctx.fillStyle = dark ? '#4a3a44' : '#fff6e6'; ctx.fillRect(tx - trx * 0.035, ty - trx * 0.24, trx * 0.07, trx * 0.24);
        ctx.fillStyle = '#c73e1d'; ctx.beginPath(); ctx.moveTo(tx - trx * 0.05, ty - trx * 0.24); ctx.lineTo(tx, ty - trx * 0.36); ctx.lineTo(tx + trx * 0.05, ty - trx * 0.24); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,205,110,0.95)'; ctx.fillRect(tx - trx * 0.018, ty - trx * 0.2, trx * 0.036, trx * 0.05);
      }
      for (let i = 0; i < 14; i++) {
        const a = rnd() * Math.PI * 2, rr = (0.55 + rnd() * 0.4) * rx;
        drawPalm(ctx, pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr * squash - (1 - rr / rx) * (pt.y - topY) * 0.4, clamp(rx * 0.11, 6, 42), rnd() - 0.5, dark);
      }
      for (let i = 0; i < 5; i++) { // boats with sails around the shore
        const a = rnd() * Math.PI * 2, bx = pt.x + Math.cos(a) * rx * 1.14, by = pt.y + Math.sin(a) * rx * squash * 1.18 + 4;
        const bs = clamp(rx * 0.07, 4, 26);
        ctx.fillStyle = dark ? '#2c2c3a' : '#7a3a1c'; ctx.beginPath(); ctx.moveTo(bx - bs, by); ctx.lineTo(bx + bs, by); ctx.lineTo(bx + bs * 0.6, by + bs * 0.4); ctx.lineTo(bx - bs * 0.6, by + bs * 0.4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = dark ? '#8a93b8' : '#fff6e6'; ctx.beginPath(); ctx.moveTo(bx, by - bs * 1.7); ctx.lineTo(bx, by); ctx.lineTo(bx + bs * 0.85, by); ctx.closePath(); ctx.fill();
      }
    }
    if (isl.kind === 'lighthouse') drawLighthouse(ctx, isl, pt, rx, topY, time, dark, litBeacons.has(isl.name));
    if (isl.runway) drawRunway(ctx, p, isl, proj, dark, time);
    // Name label when close enough to matter.
    if (rx > 120) {
      ctx.font = `bold ${clamp(rx * 0.055, 13, 21)}px "Segoe UI",system-ui,sans-serif`; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,16,24,0.45)'; const label = isl.name, tw = ctx.measureText(label).width;
      ctx.beginPath(); ctx.roundRect(pt.x - tw / 2 - 9, topY - rx * 0.16 - 15, tw + 18, 25, 12); ctx.fill();
      ctx.fillStyle = '#ffe9cf'; ctx.fillText(label, pt.x, topY - rx * 0.16 + 3);
    }
    // Distance haze.
    const fogA = clamp((Math.hypot(isl.x - p.x, isl.z - p.z) - 9000) / 26000, 0, 0.5);
    if (fogA > 0.02) { ctx.fillStyle = sky.fog + fogA + ')'; ctx.beginPath(); ctx.ellipse(pt.x, (pt.y + topY) / 2, rx * 1.02, Math.max(rx * squash, (pt.y - topY) * 0.75), 0, 0, Math.PI * 2); ctx.fill(); }
  }
}

function drawVolcano(ctx, isl, pt, rx, topY, time, dark) {
  const craterY = topY - rx * 0.58, craterW = rx * 0.27;
  const cone = ctx.createLinearGradient(pt.x - rx, 0, pt.x + rx, 0);
  cone.addColorStop(0, dark ? '#2e2430' : '#5e4a3e'); cone.addColorStop(0.5, dark ? '#4a3038' : '#8a6250'); cone.addColorStop(1, dark ? '#6e3a34' : '#c98a5e');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(pt.x - rx * 0.96, pt.y + rx * 0.05);
  ctx.quadraticCurveTo(pt.x - rx * 0.42, (pt.y + craterY) / 2, pt.x - craterW, craterY);
  ctx.lineTo(pt.x + craterW, craterY);
  ctx.quadraticCurveTo(pt.x + rx * 0.45, (pt.y + craterY) / 2, pt.x + rx * 0.96, pt.y + rx * 0.05);
  ctx.quadraticCurveTo(pt.x, pt.y + rx * 0.30, pt.x - rx * 0.96, pt.y + rx * 0.05);
  ctx.fill();
  // Ash gullies + glowing lava streaks down the warm flank.
  const rnd = seeded(5150);
  for (let i = 0; i < 9; i++) {
    const t = (i / 8 - 0.5) * 1.5, sx = pt.x + t * craterW * 0.9;
    ctx.strokeStyle = i % 3 === 0 ? `rgba(255,${110 + Math.floor(40 * Math.sin(time * 2 + i))},40,0.9)` : 'rgba(40,28,26,0.4)';
    ctx.lineWidth = Math.max(1.6, rx * (i % 3 === 0 ? 0.016 : 0.022));
    ctx.beginPath(); ctx.moveTo(sx, craterY + 3);
    ctx.quadraticCurveTo(pt.x + t * rx * 0.55, (pt.y + craterY) / 2, pt.x + t * rx * 0.88, pt.y + rx * 0.02); ctx.stroke();
  }
  ellipse(ctx, pt.x, craterY, craterW, craterW * 0.30, '#3a2226');
  const lava = ctx.createRadialGradient(pt.x, craterY, 1, pt.x, craterY, craterW);
  lava.addColorStop(0, '#ffe9a0'); lava.addColorStop(0.5, '#ff7a26'); lava.addColorStop(1, 'rgba(200,60,20,0.15)');
  ellipse(ctx, pt.x, craterY, craterW * 0.82, craterW * 0.24, lava);
  // Smoke plume drifting with the wind, lit from below by the crater.
  for (let i = 0; i < 9; i++) {
    const ph = (time * 0.07 + i / 9) % 1;
    const sx = pt.x + ph * rx * 0.85 + Math.sin(time * 0.6 + i * 2) * rx * 0.03;
    const sy = craterY - ph * rx * 0.85, sr = rx * (0.10 + ph * 0.24);
    const g = ctx.createRadialGradient(sx, sy + sr * 0.4, 1, sx, sy, sr);
    g.addColorStop(0, dark ? 'rgba(255,150,90,0.34)' : 'rgba(255,240,230,0.5)');
    g.addColorStop(1, 'rgba(120,110,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }
  void rnd;
}

function drawLighthouse(ctx, isl, pt, rx, topY, time, dark, lit) {
  const bx = pt.x, by = topY + rx * 0.10, h = clamp(rx * 0.62, 26, 190), w = h * 0.20;
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e8452a' : '#fff6e6'; const y0 = by - h * i / 5, ww = w * (1 - i * 0.09); ctx.fillRect(bx - ww / 2, y0 - h / 5, ww, h / 5 + 1); }
  ctx.fillStyle = '#2b2b33'; ctx.fillRect(bx - w * 0.42, by - h - h * 0.13, w * 0.84, h * 0.13);
  ctx.beginPath(); ctx.moveTo(bx - w * 0.55, by - h - h * 0.13); ctx.lineTo(bx, by - h - h * 0.30); ctx.lineTo(bx + w * 0.55, by - h - h * 0.13); ctx.closePath(); ctx.fill();
  const lampY = by - h - h * 0.065;
  const on = lit || dark;
  if (on) {
    const sweep = Math.sin(time * 0.7 + isl.x) * 0.9;
    for (const dir of [-1, 1]) {
      const g = ctx.createLinearGradient(bx, lampY, bx + dir * h * 3.4, lampY + sweep * h * 0.8);
      g.addColorStop(0, 'rgba(255,230,160,0.55)'); g.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx, lampY);
      ctx.lineTo(bx + dir * h * 3.4, lampY + sweep * h * 0.8 - h * 0.34);
      ctx.lineTo(bx + dir * h * 3.4, lampY + sweep * h * 0.8 + h * 0.34); ctx.closePath(); ctx.fill();
    }
    const g = ctx.createRadialGradient(bx, lampY, 1, bx, lampY, h * 0.5);
    g.addColorStop(0, 'rgba(255,240,190,0.95)'); g.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, lampY, h * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = on ? '#fff3c4' : '#9aa4b8'; ctx.beginPath(); ctx.arc(bx, lampY, Math.max(3, w * 0.24), 0, Math.PI * 2); ctx.fill();
}

export function drawRunway(ctx, p, isl, proj, dark, time) {
  const rw = isl.runway, s = Math.sin(rw.hdg), c = Math.cos(rw.hdg);
  const corner = (along, across) => proj.project(rw.x + s * along + c * across, rw.z + c * along - s * across, 26);
  const a = corner(-rw.len / 2, -rw.wid / 2), b = corner(-rw.len / 2, rw.wid / 2), d = corner(rw.len / 2, rw.wid / 2), e = corner(rw.len / 2, -rw.wid / 2);
  if (!a || !b || !d || !e) return;
  ctx.fillStyle = dark ? '#23232e' : '#3c3f46';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,230,0.9)'; ctx.lineWidth = clamp(a.scale * 4, 1.2, 4);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(e.x, e.y); ctx.moveTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.stroke();
  // Threshold piano keys + centreline dashes.
  ctx.fillStyle = '#fff6e6';
  for (const end of [-1, 1]) for (let i = -2; i <= 2; i++) {
    const p1 = corner(end * (rw.len / 2 - 46), i * rw.wid * 0.17), p2 = corner(end * (rw.len / 2 - 8), i * rw.wid * 0.17);
    if (p1 && p2) { ctx.lineWidth = clamp(p1.scale * 7, 1, 7); ctx.strokeStyle = '#fff6e6'; ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  for (let along = -rw.len / 2 + 90; along < rw.len / 2 - 60; along += 120) {
    const p1 = corner(along, 0), p2 = corner(along + 56, 0);
    if (p1 && p2) { ctx.lineWidth = clamp(p1.scale * 5, 1, 5); ctx.strokeStyle = 'rgba(255,220,150,0.95)'; ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
  // Edge lights + PAPI glidepath lights beside the near threshold.
  for (let along = -rw.len / 2; along <= rw.len / 2; along += 150) for (const side of [-1, 1]) {
    const pt = corner(along, side * (rw.wid / 2 + 9)); if (!pt) continue;
    const r = clamp(pt.scale * 7, 1.6, 6);
    const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 3.2);
    g.addColorStop(0, dark ? 'rgba(255,220,150,0.95)' : 'rgba(255,240,200,0.7)'); g.addColorStop(1, 'rgba(255,210,130,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
  }
  const distToThr = Math.hypot(p.x - (rw.x - s * rw.len / 2), p.z - (rw.z - c * rw.len / 2));
  const glide = p.alt / Math.max(1, distToThr * 3.28084); // ~0.052 = 3 degrees
  const whites = glide > 0.075 ? 4 : glide > 0.058 ? 3 : glide > 0.045 ? 2 : glide > 0.034 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    const pt = corner(-rw.len / 2 + 60, -rw.wid / 2 - 34 - i * 17); if (!pt) continue;
    const r = clamp(pt.scale * 10, 2.4, 9), col = i < whites ? '255,246,230' : '255,70,50';
    const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r * 3.4);
    g.addColorStop(0, `rgba(${col},0.98)`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  void time;
}

export function drawObjective(ctx, p, obj, proj, time, isNext) {
  if (!obj) return;
  const dist = Math.hypot(obj.x - p.x, obj.z - p.z);
  if (obj.kind === 'ring') {
    const pt = proj.project(obj.x, obj.z, obj.alt); if (!pt) return;
    const r = Math.max(14, obj.r * pt.scale);
    const pulse = 1 + Math.sin(time * 3.2) * 0.035;
    for (const [rr, style, lw] of [[r * 1.22 * pulse, 'rgba(255,150,50,0.20)', r * 0.30], [r * pulse, isNext ? '#ffb35c' : 'rgba(255,200,150,0.45)', Math.max(3, r * 0.085)], [r * 0.86 * pulse, 'rgba(255,243,196,0.95)', Math.max(2, r * 0.035)]]) {
      ctx.strokeStyle = style; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(pt.x, pt.y, rr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(time * 0.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, r * 0.03); ctx.setLineDash([r * 0.16, r * 0.11]);
    ctx.beginPath(); ctx.arc(0, 0, r * 1.07 * pulse, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); ctx.setLineDash([]);
    // Chevrons on the ring + sparkles.
    ctx.fillStyle = '#fff3c4';
    for (let i = 0; i < 4; i++) { const a = time * 0.9 + i * Math.PI / 2; ctx.save(); ctx.translate(pt.x + Math.cos(a) * r, pt.y + Math.sin(a) * r); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -r * 0.09); ctx.lineTo(r * 0.07, r * 0.07); ctx.lineTo(-r * 0.07, r * 0.07); ctx.closePath(); ctx.fill(); ctx.restore(); }
    if (isNext) labelPill(ctx, pt.x, pt.y - r - 26, `◎ RING · ${Math.round(dist)} m`);
  } else if (obj.kind === 'drop') {
    const pt = proj.project(obj.x, obj.z, 0); if (!pt) return;
    const r = Math.max(18, obj.r * pt.scale * 0.62);
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.8 + i / 3) % 1;
      ctx.strokeStyle = `rgba(255,200,90,${0.85 - ph * 0.7})`; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r * (0.35 + ph * 0.75), r * (0.35 + ph * 0.75) * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Stranded boat at the centre of the drop zone.
    const bs = clamp(pt.scale * 130, 12, 74);
    ctx.fillStyle = '#8a3a1c'; ctx.beginPath(); ctx.moveTo(pt.x - bs, pt.y); ctx.lineTo(pt.x + bs, pt.y); ctx.lineTo(pt.x + bs * 0.62, pt.y + bs * 0.34); ctx.lineTo(pt.x - bs * 0.62, pt.y + bs * 0.34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6e6'; ctx.fillRect(pt.x - bs * 0.4, pt.y - bs * 0.42, bs * 0.8, bs * 0.42);
    ctx.fillStyle = '#c73e1d'; ctx.fillRect(pt.x - bs * 0.4, pt.y - bs * 0.42, bs * 0.8, bs * 0.13);
    ctx.strokeStyle = '#5e2c14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pt.x + bs * 0.55, pt.y); ctx.lineTo(pt.x + bs * 0.55, pt.y - bs * 0.95); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(pt.x + bs * 0.55, pt.y - bs * 0.95); ctx.lineTo(pt.x + bs * 1.05, pt.y - bs * 0.72); ctx.lineTo(pt.x + bs * 0.55, pt.y - bs * 0.55); ctx.closePath(); ctx.fill();
    if (isNext) labelPill(ctx, pt.x, pt.y - bs - 30, `✉ DROP · ${Math.round(dist)} m`);
  } else if (obj.kind === 'beacon') {
    const pt = proj.project(obj.x, obj.z, obj.alt); if (!pt) return;
    const g = ctx.createLinearGradient(pt.x, pt.y - 260, pt.x, pt.y + 60);
    g.addColorStop(0, 'rgba(255,220,150,0)'); g.addColorStop(0.75, 'rgba(255,210,130,0.5)'); g.addColorStop(1, 'rgba(255,190,110,0.08)');
    ctx.fillStyle = g; ctx.fillRect(pt.x - 17, pt.y - 260, 34, 320);
    const r = 26 + Math.sin(time * 4) * 5;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.stroke();
    if (isNext) labelPill(ctx, pt.x, pt.y - 52, `✦ BEACON · ${Math.round(dist)} m`);
  } else if (obj.kind === 'land') {
    const pt = proj.project(obj.x, obj.z, 40); if (!pt) return;
    const bob = Math.sin(time * 2.6) * 7;
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(pt.x, pt.y - 64 + bob); ctx.lineTo(pt.x - 17, pt.y - 98 + bob); ctx.lineTo(pt.x + 17, pt.y - 98 + bob); ctx.closePath(); ctx.fill();
    if (isNext) labelPill(ctx, pt.x, pt.y - 122 + bob, `▼ LAND · ${Math.round(dist)} m`);
  }
}
function labelPill(ctx, x, y, text) {
  ctx.font = 'bold 16px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(24,14,18,0.72)'; ctx.beginPath(); ctx.roundRect(x - tw / 2 - 11, y - 15, tw + 22, 27, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffe9cf'; ctx.fillText(text, x, y + 4);
}

export function drawCloudsBirds(ctx, W, H, p, sky, time, proj) {
  for (const cl of CLOUDS) {
    const drift = (time * 14) % 26000;
    const pt = proj.project(((cl.x + drift + 13000) % 26000) - 13000, cl.z, cl.alt);
    if (!pt || pt.fwd > 26000 || pt.fwd < 3200) continue;
    const s = cl.s * pt.scale * 0.55; if (s < 7) continue;
    const rnd = seeded(cl.seed);
    for (let i = 0; i < 6; i++) {
      const ox = (rnd() - 0.5) * s * 1.7, oy = (rnd() - 0.5) * s * 0.34, r = s * (0.34 + rnd() * 0.34);
      const g = ctx.createRadialGradient(pt.x + ox, pt.y + oy - r * 0.35, 1, pt.x + ox, pt.y + oy, r);
      g.addColorStop(0, sky.dark > 0.4 ? 'rgba(150,140,190,0.26)' : 'rgba(255,246,236,0.40)');
      g.addColorStop(0.7, sky.dark > 0.4 ? 'rgba(90,80,130,0.20)' : 'rgba(255,214,190,0.30)');
      g.addColorStop(1, 'rgba(255,200,180,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(pt.x + ox, pt.y + oy, r * 1.65, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = sky.dark > 0.4 ? 'rgba(220,225,255,0.8)' : 'rgba(40,40,60,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const b of BIRDS) {
    const bx = b.x + Math.sin(time * 0.11 + b.ph) * 900, bz = b.z + Math.cos(time * 0.09 + b.ph) * 900;
    const pt = proj.project(bx, bz, b.alt); if (!pt || pt.fwd > 9000) continue;
    const s = clamp(pt.scale * 60, 4, 22), flap = Math.sin(time * 7 + b.ph * 3) * s * 0.45;
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * s * 2.2, oy = Math.abs(i - 1) * s * 0.8;
      ctx.beginPath(); ctx.moveTo(pt.x + ox - s, pt.y + oy - flap); ctx.quadraticCurveTo(pt.x + ox - s * 0.3, pt.y + oy + s * 0.25, pt.x + ox, pt.y + oy);
      ctx.quadraticCurveTo(pt.x + ox + s * 0.3, pt.y + oy + s * 0.25, pt.x + ox + s, pt.y + oy - flap); ctx.stroke();
    }
  }
  void W; void H;
}

export function drawCargo(ctx, cargoes, proj, time) {
  for (const c of cargoes) {
    const pt = proj.project(c.x, c.z, c.altFt); if (!pt) continue;
    const s = clamp(pt.scale * 46, 5, 30);
    if (c.altFt < 560 && !c.landed) { // parachute
      ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.arc(pt.x, pt.y - s * 1.15, s * 1.05, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3da'; ctx.beginPath(); ctx.arc(pt.x, pt.y - s * 1.15, s * 0.55, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,40,30,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pt.x - s, pt.y - s * 1.15); ctx.lineTo(pt.x, pt.y); ctx.moveTo(pt.x + s, pt.y - s * 1.15); ctx.lineTo(pt.x, pt.y); ctx.stroke();
    }
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(c.landed ? 0 : Math.sin(c.spin) * 0.3);
    ctx.fillStyle = '#c98a4e'; ctx.fillRect(-s * 0.55, -s * 0.45, s * 1.1, s * 0.9);
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2; ctx.strokeRect(-s * 0.55, -s * 0.45, s * 1.1, s * 0.9);
    ctx.beginPath(); ctx.moveTo(-s * 0.55, 0); ctx.lineTo(s * 0.55, 0); ctx.stroke();
    ctx.fillStyle = '#c73e1d'; ctx.font = `bold ${Math.max(9, s * 0.6)}px Georgia,serif`; ctx.textAlign = 'center'; ctx.fillText('✉', 0, s * 0.22);
    ctx.restore();
  }
  void time;
}

// Wind streaks + burst particles (splash, dust, ring sparkles) in screen space.
export function drawParticles(ctx, W, H, particles, p, dt) {
  ctx.lineCap = 'round';
  if (!p.dead && p.spd > 55) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 14; i++) {
      const seedv = Math.sin(i * 127.1) * 43758.5, fx = seedv - Math.floor(seedv);
      const ph = ((performance.now() / 1000) * (0.35 + p.spd / 160) + fx * 7) % 1;
      const ang = fx * Math.PI * 2, rad = 130 + ph * Math.max(W, H) * 0.52;
      const x = W / 2 + Math.cos(ang) * rad, y = H * 0.52 + Math.sin(ang) * rad * 0.62;
      ctx.lineWidth = 1.6 + ph * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * (16 + ph * 46), y + Math.sin(ang) * (10 + ph * 28)); ctx.stroke();
    }
  }
  for (const pt of particles) {
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.grav || 0) * dt;
    if (pt.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, pt.life / (pt.maxLife * 0.6));
    ctx.fillStyle = pt.col; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1 + (1 - pt.life / pt.maxLife) * 1.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  return particles.filter((pt) => pt.life > 0);
}
export function burst(particles, x, y, kind) {
  const cols = { splash: ['#eaf7ff', '#9fd8ee', '#ffffff'], dust: ['#d8b98a', '#b98a5e', '#8a6a44'], spark: ['#ffd166', '#fff3c4', '#ff9a3c'], smoke: ['#5a5258', '#3a343c', '#7a6e72'] }[kind];
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * (kind === 'spark' ? 320 : 230);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'splash' ? 190 : 60), r: 3 + Math.random() * 7, life: 0.7 + Math.random() * 0.9, maxLife: 1.4, col: cols[i % 3], grav: kind === 'spark' ? 60 : 340 });
  }
}
