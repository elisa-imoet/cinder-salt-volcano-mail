// main.js — boot, game state, mission flow, objective checks, overlays, screenshot staging hook.
import { MISSIONS } from './missions.js';
import { ISLANDS } from './world.js';
import { newPlane, stepFlight, stepCargo } from './physics.js';
import { makeProjector, drawSkySea, drawIslands, drawObjective, drawCloudsBirds, drawCargo, drawParticles, burst } from './render.js';
import { drawBiplane } from './aircraft.js';
import { drawHud } from './hud.js';
import { PilotInput, HELP_LINES } from './input.js';
import { MailAudio } from './audio.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay'), status = document.getElementById('status');
const audio = new MailAudio();
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();

const state = {
  phase: 'menu', mission: MISSIONS[0], objIndex: 0, objective: null, plane: newPlane(MISSIONS[0].start),
  score: 0, elapsed: 0, windKt: 4, sky: 'dawn', cargoes: [], particles: [], litBeacons: new Set(),
  banner: '', bannerUntil: 0, warning: '', paused: false, hold: false, result: null, help: false,
  prevDist: null, warnCooldown: 0,
};
state.plane.fuel = MISSIONS[0].fuel; state.plane.cargo = MISSIONS[0].cargo;
state.objective = MISSIONS[0].objectives[0];

function banner(text, secs = 3.2) { state.banner = text; state.bannerUntil = performance.now() / 1000 + secs; status.textContent = text; }
function startMission(index) {
  const m = MISSIONS[index] || MISSIONS[0];
  state.mission = m; state.objIndex = 0; state.objective = m.objectives[0] || null;
  state.plane = newPlane(m.start); state.plane.fuel = m.fuel; state.plane.cargo = m.cargo;
  state.score = 0; state.elapsed = 0; state.windKt = m.wind; state.sky = m.sky;
  state.cargoes = []; state.particles = []; state.litBeacons = new Set();
  state.phase = 'fly'; state.paused = false; state.hold = false; state.result = null; state.prevDist = null;
  overlay.innerHTML = ''; audio.ensure();
  banner(`${m.title} — ${m.objective ? '' : ''}${state.objective ? state.objective.label : 'Free flight!'}`);
}
function showMenu() {
  state.phase = 'menu';
  overlay.innerHTML = `<div class="card">
    <h1>✉ Cinder &amp; Salt</h1><h2>Volcano Mail Run</h2>
    <p>Fly the red mail biplane between volcanic islands at golden hour. Thread glowing rings,
    drop supply crates, light storm beacons, and grease the landing — fuel, cargo weight,
    gusts and damage turn every sortie into decisions.</p>
    <div class="missions">
      ${MISSIONS.map((m, i) => `<button data-mission="${i}">${m.id === 0 ? '✈' : m.id + '.'} ${m.title.replace(/^Mission \d · /, '')}</button>`).join('')}
    </div>
    <button class="primary" id="start-btn">▶ Start Mission 1</button>
    <p class="keys">${HELP_LINES.map((l) => l.replace(/(Mouse|W\/S|Shift\/Ctrl|Space|F|P|M|R|H|A\/D|←\/→|↑\/↓)/g, '<b>$1</b>')).join('<br>')}</p>
  </div>`;
  document.getElementById('start-btn').addEventListener('click', () => startMission(0));
  overlay.querySelectorAll('[data-mission]').forEach((b) => b.addEventListener('click', () => startMission(Number(b.dataset.mission))));
}
function showResult(title, lines, won) {
  state.phase = 'result';
  const idx = MISSIONS.indexOf(state.mission);
  overlay.innerHTML = `<div class="card">
    <h1>${won ? '★' : '✈'} ${title}</h1><h2>${state.mission.title}</h2>
    ${lines.map((l) => `<p>${l}</p>`).join('')}
    <p><b>Score ${state.score}</b> · Time ${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')} · Fuel ${Math.round(state.plane.fuel)}% · Damage ${Math.round(state.plane.damage)}%</p>
    <button class="primary" id="again-btn">↻ Fly again (R)</button>
    ${won && idx < 3 ? '<button id="next-btn">Next mission ▶</button>' : ''}
    <button id="menu-btn">Missions</button>
  </div>`;
  document.getElementById('again-btn').addEventListener('click', () => startMission(idx));
  document.getElementById('menu-btn').addEventListener('click', showMenu);
  const next = document.getElementById('next-btn');
  if (next) next.addEventListener('click', () => startMission(idx + 1));
}
function completeObjective(points, message) {
  state.score += points; banner(`${message}  +${points}`);
  state.objIndex += 1; state.objective = state.mission.objectives[state.objIndex] || null; state.prevDist = null;
  if (!state.objective && state.mission.id !== 0) {
    const fuelBonus = Math.round(state.plane.fuel * 4), cleanBonus = state.plane.damage < 5 ? 250 : 0;
    state.score += fuelBonus + cleanBonus;
    audio.fanfare();
    showResult('Mail delivered!', [`Every objective complete. Fuel bonus +${fuelBonus}${cleanBonus ? `, clean airframe +${cleanBonus}` : ''}.`], true);
  }
}
function dropCargo() {
  const p = state.plane;
  if (state.phase !== 'fly' || p.cargo <= 0 || p.onGround || p.dead) { if (p.cargo <= 0) banner('No cargo left!'); return; }
  p.cargo -= 1;
  const v = p.spd * 0.514;
  state.cargoes.push({ x: p.x, z: p.z, altFt: p.alt - 12, vx: Math.sin(p.hdg) * v, vz: Math.cos(p.hdg) * v, vy: -2, spin: 0, landed: false, scored: false });
  audio.cargoDrop(); banner(`Cargo away! ${p.cargo} left`, 1.6);
}
const input = new PilotInput(canvas, {
  onKey(k) {
    audio.ensure();
    if (k === 'enter' && state.phase === 'menu') startMission(0);
    else if (k === ' ') dropCargo();
    else if (k === 'f' && state.phase === 'fly') { state.plane.flaps = !state.plane.flaps; banner(state.plane.flaps ? 'Flaps down — slower, draggier' : 'Flaps up', 1.4); }
    else if (k === 'p' && state.phase === 'fly') { state.paused = !state.paused; banner(state.paused ? 'Paused — P to resume' : 'Resumed', 1.4); }
    else if (k === 'm') banner(audio.toggleMute() ? 'Sound muted' : 'Sound on', 1.2);
    else if (k === 'r' && state.phase !== 'menu') startMission(MISSIONS.indexOf(state.mission));
    else if (k === 'h') { state.help = !state.help; if (state.help) banner(HELP_LINES.join('  ·  '), 6); }
    else if (k === 'escape') showMenu();
    else if (['1', '2', '3', '4', '5'].includes(k) && state.phase === 'menu') startMission(Number(k) - 1);
  },
  onMouseDown() { audio.ensure(); },
});

function checkObjectives(dt) {
  const p = state.plane, obj = state.objective;
  // Cargo landings score against the current drop objective (or any near miss teaches distance).
  for (const c of state.cargoes) {
    if (c.landed || !stepCargo(c, dt)) continue;
    c.landed = true;
    const proj = makeProjector(p, W, H), pt = proj.project(c.x, c.z, c.altFt);
    if (pt) burst(state.particles, pt.x, pt.y, c.altFt <= 2 ? 'splash' : 'dust');
    if (obj && obj.kind === 'drop' && !c.scored) {
      c.scored = true;
      const d = Math.hypot(c.x - obj.x, c.z - obj.z);
      if (d <= obj.r) { audio.cargoHit(); completeObjective(Math.round(500 - d * 0.6), `Crate on target (${Math.round(d)} m)!`); }
      else { audio.splash(); banner(`Crate missed by ${Math.round(d)} m — lead the target, fly lower!`, 3); if (p.cargo <= 0) showResult('Out of crates', ['The stranded crew still waits. Drop earlier and lower — cargo keeps your forward speed.'], false); }
    } else if (c.altFt <= 2) audio.splash();
  }
  if (!obj || state.phase !== 'fly') return;
  const dist = Math.hypot(obj.x - p.x, obj.z - p.z);
  if (obj.kind === 'ring') {
    // Crossing the ring plane within its radius counts; clipping the edge costs damage.
    const rel = ((Math.atan2(obj.x - p.x, obj.z - p.z) - p.hdg + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const lateral = Math.abs(Math.sin(rel)) * dist, altOff = Math.abs(p.alt - obj.alt) / 3.28084;
    const miss = Math.hypot(lateral, altOff);
    if (state.prevDist !== null && state.prevDist > 60 && dist <= Math.max(90, state.prevDist) && Math.abs(rel) > 1.2) {
      if (miss <= obj.r) { audio.ringChime(); burst(state.particles, W / 2, H * 0.42, 'spark'); completeObjective(400, 'Clean through the ring!'); }
      else if (miss <= obj.r * 1.35) { p.damage = Math.min(100, p.damage + 14); audio.thud(true); banner('Clipped the ring edge! Damage +14%', 2.6); }
    }
    if (dist < obj.r * 0.8 && altOff * 3.28084 < obj.r * 1.4 && lateral < obj.r * 0.8) {
      audio.ringChime(); burst(state.particles, W / 2, H * 0.42, 'spark'); completeObjective(400, 'Clean through the ring!');
    }
  } else if (obj.kind === 'beacon') {
    if (dist < obj.r && Math.abs(p.alt - obj.alt) < 620) {
      const isl = ISLANDS.reduce((a, b) => Math.hypot(b.x - obj.x, b.z - obj.z) < Math.hypot(a.x - obj.x, a.z - obj.z) ? b : a);
      state.litBeacons.add(isl.name); audio.beaconLit();
      burst(state.particles, W / 2, H * 0.36, 'spark');
      completeObjective(450, `${isl.name} lamp lit!`);
    }
  }
  state.prevDist = dist;
}
function handleEvents(events) {
  const p = state.plane;
  for (const ev of events) {
    if (ev.type === 'landing') {
      audio.thud(ev.grade === 'HARD');
      burst(state.particles, W / 2, H * 0.78, 'dust');
      const obj = state.objective;
      const atTarget = obj && obj.kind === 'land' && Math.hypot(ev.runway.runway.x - obj.x, ev.runway.runway.z - obj.z) < 900;
      if (atTarget) {
        banner(`${ev.grade} landing ${'★'.repeat(ev.stars)}${'☆'.repeat(3 - ev.stars)} · VSI ${ev.vsi} fpm`);
        completeObjective(ev.points, `${ev.grade} landing!`);
      } else if (state.mission.id === 0) { state.score += ev.points; banner(`${ev.grade} landing ${'★'.repeat(ev.stars)} +${ev.points} — throttle up + W to take off again`); }
      else banner(`${ev.grade} landing at the wrong strip — take off and head for the marker!`, 4);
    } else if (ev.type === 'crash') {
      audio.crash(); if (p.alt <= 2) audio.splash();
      burst(state.particles, W / 2, H * 0.72, p.alt <= 2 ? 'splash' : 'smoke');
      burst(state.particles, W / 2, H * 0.72, 'dust');
      state.result = ev.cause;
      setTimeout(() => { if (state.phase === 'fly') showResult('Down!', [ev.cause, 'Throttle discipline, flare late and gentle, and mind the gusts — the mail must get through.'], false); }, 1500);
    } else if (ev.type === 'takeoff') banner('Airborne again!', 1.6);
  }
}
function updateWarning() {
  const p = state.plane;
  state.warning = p.dead ? '' : p.stalled ? '⚠ STALL — nose down, add throttle!' :
    p.overspeed ? '⚠ OVERSPEED — airframe straining!' :
    p.fuel <= 0 ? '⚠ OUT OF FUEL — glide to a strip!' :
    p.fuel < 18 ? '⚠ LOW FUEL' :
    p.damage > 70 ? '⚠ HEAVY DAMAGE — land soon!' :
    (p.alt < 260 && p.vsi < -650 && !p.onGround) ? '⚠ SINK RATE — flare!' : '';
  if (state.warning && performance.now() / 1000 > state.warnCooldown) { audio.warning(); state.warnCooldown = performance.now() / 1000 + 1.1; }
}

// Screenshot staging: honest game state posed for the camera (rendering is the real game).
function setScene(name) {
  const pose = (mi, objIdx, plane, extra = {}) => {
    startMission(mi); Object.assign(state.plane, plane);
    state.objIndex = objIdx; state.objective = state.mission.objectives[objIdx] || null;
    Object.assign(state, extra); state.hold = true; state.phase = 'fly'; overlay.innerHTML = '';
  };
  if (name === 'cover') pose(0, 0, { x: 463, z: 260, alt: 1000, hdg: 0.277, spd: 96, throttle: 0.72, fuel: 88, cargo: 1, bank: -0.08, pitch: 0.03 },
    { score: 0, elapsed: 38, banner: '', bannerUntil: 0 });
  else if (name === 'harbour') pose(1, 0, { x: -1600, z: 11200, alt: 560, hdg: 4.55, spd: 88, throttle: 0.62, fuel: 81, cargo: 3, bank: 0.12, pitch: -0.02 },
    { score: 250, elapsed: 96, banner: '', bannerUntil: 0 });
  else if (name === 'beacon') pose(2, 0, { x: 4300, z: 11300, alt: 900, hdg: 0.71, spd: 99, throttle: 0.78, fuel: 66, cargo: 1, bank: 0.14, pitch: 0.02 },
    { score: 850, elapsed: 143, banner: 'Beacon Rock lamp lit!  +450', bannerUntil: performance.now() / 1000 + 30 });
  else if (name === 'landing') pose(3, 1, { x: 380, z: -1950, alt: 290, hdg: 0.02, spd: 74, throttle: 0.34, fuel: 58, cargo: 0, bank: 0.02, pitch: -0.05, flaps: true, vsi: -420 },
    { score: 400, elapsed: 88, banner: '', bannerUntil: 0 });
  else if (name === 'menu') { startMission(0); state.hold = true; showMenu(); }
  return state;
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  // Clamp both ways: a tab-switch hitch must not teleport the plane, and a
  // duplicate timestamp must not freeze physics for a frame.
  const dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000)); last = now;
  const time = now / 1000;
  if (state.banner && time > state.bannerUntil) state.banner = '';
  if (state.phase === 'fly' && !state.paused && !state.hold) {
    state.elapsed += dt;
    const events = [];
    stepFlight(state.plane, input.axes(), dt, state.windKt, time, events);
    handleEvents(events);
    checkObjectives(dt);
    updateWarning();
  } else if (state.hold) { state.plane.propAngle += dt * 30; updateWarning(); state.warning = ''; }
  audio.update(state.plane.throttle, state.plane.spd, state.phase === 'fly' && !state.paused);
  // Draw: world rolls gently against the bank so the camera never fights the pilot.
  const p = state.plane, proj = makeProjector(p, W, H);
  ctx.save();
  ctx.translate(W / 2, H * 0.52); ctx.rotate(-p.bank * 0.42); ctx.translate(-W / 2, -H * 0.52);
  const { sky } = drawSkySea(ctx, W, H, p, state.sky, time, proj);
  drawIslands(ctx, W, H, p, sky, time, proj, state.litBeacons);
  // Future objectives faint, next one bright.
  state.mission.objectives.forEach((o, i) => { if (i > state.objIndex) drawObjective(ctx, p, o, proj, time, false); });
  if (state.objective && state.phase !== 'menu') drawObjective(ctx, p, state.objective, proj, time, true);
  drawCargo(ctx, state.cargoes, proj, time);
  drawCloudsBirds(ctx, W, H, p, sky, time, proj);
  ctx.restore();
  state.particles = drawParticles(ctx, W, H, state.particles, p, dt);
  drawBiplane(ctx, W, H, p, time);
  if (state.phase !== 'menu') drawHud(ctx, W, H, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(10,8,16,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffe9cf'; ctx.font = 'bold 44px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('❚❚ Paused — P to resume', W / 2, H / 2);
    ctx.font = '600 20px "Segoe UI",system-ui,sans-serif'; ctx.fillStyle = '#ffd9a8';
    ctx.fillText('M mute · R restart mission · H help', W / 2, H / 2 + 42);
  }
}
showMenu();
requestAnimationFrame(frame);
window.__cinderSalt = { state, startMission, setScene, dropCargo, MISSIONS };
