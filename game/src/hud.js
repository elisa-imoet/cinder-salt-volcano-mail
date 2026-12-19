// hud.js — lit instruments: big ALT / SPD / HDG gauges, compass strip, fuel + throttle,
// mission card, score, warnings, objective arrow. Everything readable at thumbnail size.
const FONT = '"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif';
function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(22,14,20,0.78)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,0.85)'; ctx.lineWidth = 2; ctx.stroke();
}
function gauge(ctx, x, y, w, label, value, unit, frac, colour) {
  panel(ctx, x, y, w, 86, 14);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffb35c';
  ctx.font = `bold 15px ${FONT}`; ctx.fillText(label, x + w / 2, y + 24);
  ctx.fillStyle = '#fff7ea'; ctx.font = `bold 40px ${FONT}`;
  ctx.fillText(value, x + w / 2, y + 64);
  ctx.fillStyle = '#f4c99a'; ctx.font = `bold 13px ${FONT}`;
  ctx.fillText(unit, x + w / 2, y + 80);
  // Arc of tick lights around the top edge, lit to the value.
  for (let i = 0; i < 9; i++) {
    const tx = x + 14 + i * (w - 28) / 8;
    ctx.fillStyle = i / 8 <= frac ? colour : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(tx, y + 8, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}
function bar(ctx, x, y, w, label, frac, colour, warn) {
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffb35c'; ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(x + 98, y - 9, w, 15, 7); ctx.fill();
  ctx.fillStyle = warn ? '#ff5040' : colour;
  if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(x + 98, y - 9, Math.max(12, w * Math.min(1, frac)), 15, 7); ctx.fill(); }
  ctx.fillStyle = '#fff7ea'; ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`${Math.round(frac * 100)}%`, x + 106 + w, y + 4);
}

export function drawHud(ctx, W, H, s) {
  const p = s.plane, hdgDeg = Math.round(((p.hdg * 180 / Math.PI) % 360 + 360) % 360);
  // Compass strip across the top.
  panel(ctx, W / 2 - 270, 12, 540, 46, 12);
  ctx.save(); ctx.beginPath(); ctx.roundRect(W / 2 - 264, 14, 528, 42, 10); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -45; d <= 45; d += 15) {
    const deg = ((hdgDeg + d) % 360 + 360) % 360, x = W / 2 + d * 5.4;
    const card = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
    ctx.fillStyle = card ? '#ffd166' : '#f4c99a';
    ctx.font = `bold ${card ? 21 : 15}px ${FONT}`;
    ctx.fillText(card || String(deg).padStart(3, '0'), x, 42);
    ctx.fillRect(x - 1, 46, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ff5040'; ctx.beginPath(); ctx.moveTo(W / 2, 58); ctx.lineTo(W / 2 - 9, 70); ctx.lineTo(W / 2 + 9, 70); ctx.closePath(); ctx.fill();
  // Mission card top-left.
  panel(ctx, 14, 12, 348, s.objective ? 104 : 76, 14);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = `bold 19px ${FONT}`;
  ctx.fillText(s.mission.title, 28, 40);
  ctx.fillStyle = '#ffe9cf'; ctx.font = `15px ${FONT}`;
  if (s.objective) {
    ctx.fillText(`▶ ${s.objective.label}`, 28, 66);
    const dist = Math.round(Math.hypot(s.objective.x - p.x, s.objective.z - p.z));
    ctx.fillStyle = '#f4c99a';
    ctx.fillText(`Objective ${s.objIndex + 1}/${s.mission.objectives.length} · ${dist} m · wind ${s.windKt} kt`, 28, 90);
  } else ctx.fillText('Explore the archipelago — land anywhere.', 28, 66);
  // Score / time top-right.
  panel(ctx, W - 252, 12, 238, 76, 14);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffb35c'; ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('SCORE', W - 30, 36); ctx.fillText('TIME', W - 140, 36);
  ctx.fillStyle = '#fff7ea'; ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(String(s.score), W - 30, 70);
  const mm = String(Math.floor(s.elapsed / 60)), ss = String(Math.floor(s.elapsed % 60)).padStart(2, '0');
  ctx.fillText(`${mm}:${ss}`, W - 140, 70);
  // Objective direction arrow, top-centre under compass.
  if (s.objective && s.phase === 'fly') {
    const rel = ((Math.atan2(s.objective.x - p.x, s.objective.z - p.z) - p.hdg + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    ctx.save(); ctx.translate(W / 2, 104); ctx.rotate(rel);
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = 'rgba(90,40,10,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(13, 12); ctx.lineTo(0, 4); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Big three gauges bottom-left, fuel/throttle/damage bottom-right.
  const gy = H - 102;
  gauge(ctx, 14, gy, 150, 'ALTITUDE', String(Math.max(0, Math.round(p.alt))), 'FEET', Math.min(1, p.alt / 3000), '#7ee2a8');
  gauge(ctx, 174, gy, 150, 'AIRSPEED', String(Math.round(p.spd)), 'KNOTS', Math.min(1, p.spd / 140), p.stalled ? '#ff5040' : '#ffd166');
  gauge(ctx, 334, gy, 150, 'HEADING', String(hdgDeg).padStart(3, '0') + '°', 'DEGREES', hdgDeg / 360, '#8ad8ff');
  panel(ctx, W - 396, gy, 382, 86, 14);
  bar(ctx, W - 380, gy + 26, 172, '⛽ FUEL', p.fuel / 100, '#ffb35c', p.fuel < 22);
  bar(ctx, W - 380, gy + 52, 172, '⚙ THROTTLE', p.throttle, '#7ee2a8', false);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffb35c'; ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`✉ CARGO ${p.cargo}${p.flaps ? ' · FLAPS' : ''} · VSI ${p.vsi >= 0 ? '+' : ''}${Math.round(p.vsi)}`, W - 380, gy + 78);
  if (p.damage > 4) { ctx.fillStyle = p.damage > 60 ? '#ff5040' : '#ffd166'; ctx.textAlign = 'right'; ctx.fillText(`⚠ DMG ${Math.round(p.damage)}%`, W - 30, gy + 78); }
  // Artificial-horizon mini ball bottom-centre.
  const ax = W / 2, ay = H - 58;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, 42, 0, Math.PI * 2); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-p.bank); ctx.translate(0, p.pitch * 46);
  ctx.fillStyle = '#4a90c8'; ctx.fillRect(-60, -70, 120, 70);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-60, 0, 120, 70);
  ctx.fillStyle = '#fff'; ctx.fillRect(-60, -1.5, 120, 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,179,92,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ax, ay, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 26, ay); ctx.lineTo(ax - 8, ay); ctx.lineTo(ax, ay + 7); ctx.lineTo(ax + 8, ay); ctx.lineTo(ax + 26, ay); ctx.stroke();
  // Warnings centre-screen, impossible to miss.
  const warn = s.warning;
  if (warn && s.phase === 'fly') {
    const blink = Math.sin(performance.now() / 130) > -0.25;
    if (blink) {
      ctx.font = `bold 34px ${FONT}`; ctx.textAlign = 'center';
      const tw = ctx.measureText(warn).width;
      ctx.fillStyle = 'rgba(120,16,10,0.85)'; ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 22, H * 0.30, tw + 44, 54, 14); ctx.fill();
      ctx.strokeStyle = '#ff8a70'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#fff0e6'; ctx.fillText(warn, W / 2, H * 0.30 + 38);
    }
  }
  if (s.banner) {
    ctx.font = `bold 30px ${FONT}`; ctx.textAlign = 'center';
    const tw = ctx.measureText(s.banner).width;
    ctx.fillStyle = 'rgba(24,40,26,0.85)'; ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 24, H * 0.185, tw + 48, 52, 14); ctx.fill();
    ctx.strokeStyle = '#7ee2a8'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#eaffea'; ctx.fillText(s.banner, W / 2, H * 0.185 + 36);
  }
  // Control hint bottom-centre above gauges.
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,233,207,0.92)'; ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('Mouse steer · W/S climb/dive · Shift/Ctrl throttle · Space drop · F flaps · P pause', W / 2, H - 112);
}
