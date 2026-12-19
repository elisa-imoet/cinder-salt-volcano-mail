// aircraft.js — the mail biplane, drawn big in chase view: twin wings, struts, prop blur,
// pilot scarf, mail sacks, spatted wheels. Bank/pitch move it; the world rolls gently behind.
export function drawBiplane(ctx, W, H, p, time) {
  const cx = W / 2, cy = H * 0.60 + p.pitch * -46 + Math.sin(time * 2.1) * 3;
  const s = Math.min(W, H) / 720 * 0.80;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.bank * 0.82); ctx.scale(s, s);
  const dead = p.dead;
  // Soft shadow blob under the plane sells altitude over sea/land.
  ctx.fillStyle = 'rgba(10,20,30,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 148, 240, 26, 0, 0, Math.PI * 2); ctx.fill();
  const wing = (y, w, h, top, bottom) => {
    const g = ctx.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, top); g.addColorStop(1, bottom); ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w, y + 8); ctx.quadraticCurveTo(-w - 14, y - h * 0.4, -w + 34, y - h);
    ctx.lineTo(w - 34, y - h); ctx.quadraticCurveTo(w + 14, y - h * 0.4, w, y + 8);
    ctx.quadraticCurveTo(0, y + h * 1.25, -w, y + 8); ctx.fill();
    ctx.strokeStyle = 'rgba(90,26,8,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    // Rib stitching + roundels near the tips.
    ctx.strokeStyle = 'rgba(255,220,180,0.35)'; ctx.lineWidth = 1.6;
    for (let x = -w + 46; x < w - 30; x += 42) { ctx.beginPath(); ctx.moveTo(x, y - h + 4); ctx.quadraticCurveTo(x + 3, y, x, y + h * 0.55); ctx.stroke(); }
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#fff3da'; ctx.beginPath(); ctx.ellipse(sx * (w - 74), y - h * 0.28, 27, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c73e1d'; ctx.beginPath(); ctx.ellipse(sx * (w - 74), y - h * 0.28, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(sx * (w - 74), y - h * 0.28, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Aileron hinge line.
    ctx.strokeStyle = 'rgba(70,20,6,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-w + 20, y + h * 0.45); ctx.quadraticCurveTo(0, y + h * 0.95, w - 20, y + h * 0.45); ctx.stroke();
  };
  // Lower wing first (behind fuselage bottom), then tail, fuselage, top wing.
  wing(46, 252, 21, '#f2762e', '#b83a14');
  // Tailplane + rudder close to camera, striped.
  ctx.fillStyle = '#e85d17';
  ctx.beginPath(); ctx.moveTo(-128, 96); ctx.quadraticCurveTo(0, 78, 128, 96); ctx.quadraticCurveTo(0, 118, -128, 96); ctx.fill();
  ctx.strokeStyle = 'rgba(90,26,8,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff3da'; ctx.fillRect(-128, 92, 256, 6);
  const rud = ctx.createLinearGradient(0, 6, 0, 104); rud.addColorStop(0, '#ff8a3c'); rud.addColorStop(1, '#c73e1d');
  ctx.fillStyle = rud;
  ctx.beginPath(); ctx.moveTo(-7, 104); ctx.quadraticCurveTo(-30, 44, -14, 8); ctx.quadraticCurveTo(0, -2, 14, 8);
  ctx.quadraticCurveTo(30, 44, 7, 104); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff3da'; ctx.font = 'bold 21px Georgia,serif'; ctx.textAlign = 'center'; ctx.fillText('✉', 0, 58);
  // Fuselage tapering away to the engine cowling.
  const fus = ctx.createLinearGradient(-46, 0, 46, 0);
  fus.addColorStop(0, '#a83212'); fus.addColorStop(0.42, '#f2762e'); fus.addColorStop(0.58, '#ff9a4a'); fus.addColorStop(1, '#93300f');
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(-40, 92); ctx.quadraticCurveTo(-48, 18, -30, -66); ctx.quadraticCurveTo(-16, -108, 0, -112);
  ctx.quadraticCurveTo(16, -108, 30, -66); ctx.quadraticCurveTo(48, 18, 40, 92);
  ctx.quadraticCurveTo(0, 108, -40, 92); ctx.fill();
  ctx.strokeStyle = 'rgba(80,22,6,0.65)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Cream cheatline + mail sacks bulging at the sides.
  ctx.fillStyle = '#ffe9c4'; ctx.beginPath(); ctx.ellipse(0, 34, 43, 10, 0, 0, Math.PI * 2); ctx.fill();
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#e8d9b0'; ctx.beginPath(); ctx.ellipse(sx * 52, 52, 19, 26, sx * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9a7a44'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#c73e1d'; ctx.font = 'bold 15px Georgia,serif'; ctx.fillText('✉', sx * 52, 58);
  }
  // Cockpit, pilot head, goggles strap, scarf streaming in the slipstream.
  ctx.fillStyle = '#3a1c10'; ctx.beginPath(); ctx.ellipse(0, -8, 27, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -26, 16.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e3b1e'; ctx.beginPath(); ctx.arc(0, -32, 16.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = '#2b2b33'; ctx.fillRect(-16, -30, 32, 6);
  const flap = Math.sin(time * 11) * 7, flap2 = Math.sin(time * 13 + 1.4) * 9;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.quadraticCurveTo(-52, -6 + flap, -88, 10 + flap2);
  ctx.quadraticCurveTo(-50, 14 + flap, -6, 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, -12); ctx.quadraticCurveTo(38, -2 + flap2, 62, 14 + flap);
  ctx.quadraticCurveTo(34, 16 + flap2, 8, 4); ctx.closePath(); ctx.fill();
  // Interplane struts + rigging wires between the wings.
  ctx.strokeStyle = '#7a3a1c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) for (const d of [88, 172, 238]) {
    ctx.beginPath(); ctx.moveTo(sx * d, 34); ctx.lineTo(sx * (d + 14), -58); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(40,24,16,0.55)'; ctx.lineWidth = 1.4;
  for (const sx of [-1, 1]) for (const d of [88, 172]) {
    ctx.beginPath(); ctx.moveTo(sx * d, 34); ctx.lineTo(sx * (d + 98), -58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * (d + 84), 34); ctx.lineTo(sx * (d + 14), -58); ctx.stroke();
  }
  // Top wing, biggest shape in frame.
  wing(-72, 292, 25, '#ff9a4a', '#d64e16');
  ctx.fillStyle = 'rgba(255,240,210,0.9)'; ctx.font = 'bold 17px Georgia,serif';
  ctx.fillText('CINDER · SALT · MAIL', 0, -78);
  // Cabane struts to the fuselage.
  ctx.strokeStyle = '#7a3a1c'; ctx.lineWidth = 6;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 20, -34); ctx.lineTo(sx * 44, -66); ctx.stroke(); }
  // Engine cowling + spinning prop blur disc ahead of the nose.
  ctx.fillStyle = '#8a2c0e'; ctx.beginPath(); ctx.ellipse(0, -112, 25, 17, 0, 0, Math.PI * 2); ctx.fill();
  if (!dead && p.throttle > 0.02) {
    const blur = ctx.createRadialGradient(0, -118, 6, 0, -118, 96);
    blur.addColorStop(0, 'rgba(60,36,22,0.10)'); blur.addColorStop(0.78, 'rgba(60,36,22,0.28)'); blur.addColorStop(0.96, 'rgba(255,220,180,0.35)'); blur.addColorStop(1, 'rgba(60,36,22,0)');
    ctx.fillStyle = blur; ctx.beginPath(); ctx.ellipse(0, -118, 104, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(0, -118); ctx.rotate(Math.sin(p.propAngle) * 0.24);
    ctx.fillStyle = 'rgba(52,30,16,0.75)';
    ctx.beginPath(); ctx.ellipse(-62, 0, 58, 7.5, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(62, 0, 58, 7.5, 0.06, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -118, 8, 0, Math.PI * 2); ctx.fill();
  // Landing gear: legs, axle, spatted wheels.
  ctx.strokeStyle = '#5e2c14'; ctx.lineWidth = 7;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 24, 66); ctx.lineTo(sx * 66, 122); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-66, 124); ctx.lineTo(66, 124); ctx.stroke();
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#26262e'; ctx.beginPath(); ctx.ellipse(sx * 70, 130, 15, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e85d17'; ctx.beginPath(); ctx.ellipse(sx * 70, 122, 13, 15, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(sx * 70, 130, 5.5, 0, Math.PI * 2); ctx.fill();
  }
  // Navigation lights: red left, green right, white tail — lit instruments of the airframe.
  const blink = (Math.sin(time * 4.4) > 0.55) ? 1 : 0.35;
  const lamp = (x, y, col) => { const g = ctx.createRadialGradient(x, y, 0, x, y, 22); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); };
  lamp(-300, -66, `rgba(255,60,50,${blink})`); lamp(300, -66, `rgba(60,255,140,${blink})`); lamp(0, 104, 'rgba(255,255,230,0.8)');
  // Exhaust puffs + damage smoke.
  if (!dead && p.throttle > 0.25) {
    ctx.fillStyle = 'rgba(240,230,220,0.35)';
    for (let i = 0; i < 3; i++) { const ph = (time * 2.2 + i / 3) % 1; ctx.beginPath(); ctx.arc(30 + ph * 26, -88 + ph * 60, 4 + ph * 10, 0, Math.PI * 2); ctx.fill(); }
  }
  if (p.damage > 45) {
    ctx.fillStyle = 'rgba(40,36,40,0.5)';
    for (let i = 0; i < 4; i++) { const ph = (time * 1.6 + i / 4) % 1; ctx.beginPath(); ctx.arc(-8 + ph * 30, -96 + ph * 96, 7 + ph * 17, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
