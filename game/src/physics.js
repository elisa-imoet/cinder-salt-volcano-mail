// physics.js — flight model: throttle/speed/altitude trade energy, bank turns, stall, gusts, fuel, damage.
import { terrainHeightFt, runwayAt } from './world.js';
import { gradeLanding } from './missions.js';

export const FT_PER_M = 3.28084;
export function newPlane(start) {
  return {
    x: start.x, z: start.z, alt: start.alt, hdg: start.hdg, spd: start.spd,
    bank: 0, pitch: 0, throttle: 0.68, vsi: 0, fuel: 100, damage: 0, cargo: 0,
    flaps: false, stalled: false, overspeed: false, onGround: false, dead: false, propAngle: 0,
  };
}

// Advance the plane one step. events: array pushed with {type,...} for audio/banners.
export function stepFlight(p, input, dt, windKt, time, events) {
  if (p.dead) return;
  p.propAngle += dt * (4 + p.throttle * 46);
  p.throttle = Math.max(0, Math.min(1, p.throttle + input.throttleDelta * dt * 0.55));
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.4);
  p.fuel = Math.max(0, p.fuel - dt * (0.10 + p.throttle * 0.42));
  // Bank and pitch chase the pilot's axes; authority fades when slow, bites when fast.
  const authority = Math.max(0.35, Math.min(1.25, p.spd / 85));
  const targetBank = input.roll * 0.85 * authority;
  const targetPitch = input.pitch * 0.42;
  p.bank += (targetBank - p.bank) * Math.min(1, dt * 3.4);
  p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 2.6);
  // Gusts: layered sines push heading, altitude and bank; stronger wind = rougher ride.
  const gust = Math.sin(time * 0.9) * 0.5 + Math.sin(time * 2.3 + 1.7) * 0.35 + Math.sin(time * 5.1) * 0.15;
  const gustRoll = gust * windKt * 0.006;
  // Stall: slow + nose up drops the nose and the altitude.
  const stallSpeed = p.flaps ? 40 : 47;
  p.stalled = p.spd < stallSpeed && p.pitch > 0.05 && !p.onGround;
  if (p.stalled) { p.pitch -= dt * 0.9; events.push({ type: 'stall' }); }
  p.overspeed = p.spd > 128;
  if (p.overspeed) p.damage = Math.min(100, p.damage + dt * 2.2);
  // Energy: engine pushes, drag + climb bleed speed, dive gives it back. Cargo weight drags.
  const cargoDrag = p.cargo * 1.6;
  const thrust = p.throttle * 34;
  const drag = 6 + p.spd * 0.16 + (p.flaps ? 9 : 0) + cargoDrag + Math.abs(p.bank) * 5;
  p.spd += (thrust - drag - Math.sin(p.pitch) * 46) * dt;
  p.spd = Math.max(18, Math.min(152, p.spd));
  // Turn rate from bank; heading wraps 0..2π.
  const turn = Math.tan(p.bank + gustRoll) * 9.81 / Math.max(16, p.spd * 0.514) * 0.62;
  p.hdg = (p.hdg + turn * dt + gust * windKt * 0.00035 * dt * 10) % (Math.PI * 2);
  if (p.hdg < 0) p.hdg += Math.PI * 2;
  // Climb from pitch and speed; a stalled wing sinks.
  const climbFpm = Math.sin(p.pitch) * p.spd * 88 - (p.stalled ? 950 : 0) + gust * windKt * 9;
  p.vsi += (climbFpm - p.vsi) * Math.min(1, dt * 3);
  p.alt += (p.vsi / 60) * dt;
  const vMs = p.spd * 0.514;
  p.x += Math.sin(p.hdg) * vMs * dt + gust * windKt * 0.12 * dt;
  p.z += Math.cos(p.hdg) * vMs * dt;
  // Ground contact: runway landing graded, anything else is terrain/water.
  const groundFt = terrainHeightFt(p.x, p.z);
  const rw = runwayAt(p.x, p.z);
  const floorFt = rw ? Math.max(groundFt, 26) : groundFt;
  if (p.alt <= floorFt + 6 && p.vsi < 60) {
    if (rw && p.spd < 118) {
      const align = Math.abs(((p.hdg - rw.runway.hdg + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 180 / Math.PI;
      const alignDeg = Math.min(align, 180 - align);
      if (p.vsi < -1150 || alignDeg > 34) {
        p.dead = true; p.alt = floorFt;
        events.push({ type: 'crash', cause: p.vsi < -1150 ? 'Slammed into the runway — flare earlier!' : 'Touched down sideways across the strip!' });
      } else {
        const g = gradeLanding(p.vsi, alignDeg, rw.across);
        p.onGround = true; p.alt = floorFt + 6;
        if (g.grade === 'HARD') p.damage = Math.min(100, p.damage + 26);
        events.push({ type: 'landing', ...g, vsi: Math.round(p.vsi), alignDeg: Math.round(alignDeg), runway: rw });
        p.vsi = 0; p.pitch *= 0.4;
      }
    } else if (groundFt <= 2) {
      p.dead = true; p.alt = 0;
      events.push({ type: 'crash', cause: p.fuel <= 0 ? 'Out of fuel — ditched in the sea!' : 'Ditched in the sea!' });
    } else {
      p.dead = true; p.alt = groundFt;
      events.push({ type: 'crash', cause: 'Flew into the island — watch the terrain!' });
    }
  }
  if (p.onGround) { // roll out, brake with flaps/Ctrl, steer gently; lift off again if fast + climb
    p.spd = Math.max(0, p.spd - dt * (p.flaps ? 16 : 7) - dt * Math.max(0, 0.4 - p.throttle) * 10);
    if (p.spd > 58 && input.pitch > 0.4) { p.onGround = false; p.alt += 14; events.push({ type: 'takeoff' }); }
    if (p.damage >= 100) { p.dead = true; events.push({ type: 'crash', cause: 'Airframe gave up from damage!' }); }
  }
  if (p.damage >= 100 && !p.dead) { p.dead = true; events.push({ type: 'crash', cause: 'Airframe broke up — too much damage!' }); }
  p.alt = Math.min(p.alt, 6500);
}

// Falling cargo keeps the plane's forward speed, drag slows it, parachute opens low.
export function stepCargo(c, dt) {
  c.vy -= 9.8 * dt * (c.altFt < 500 ? 0.32 : 1);
  c.vx *= (1 - dt * 0.35); c.vz *= (1 - dt * 0.35);
  c.x += c.vx * dt; c.z += c.vz * dt; c.altFt += c.vy * FT_PER_M * dt;
  c.spin += dt * 2.4;
  return c.altFt <= Math.max(0, terrainHeightFt(c.x, c.z));
}
