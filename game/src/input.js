// input.js — keyboard + mouse steering. Mouse position steers (offset from centre = bank/pitch),
// arrows/WASD nudge the same axes, Shift/Ctrl work the throttle so W/S stay free for pitch.
export class PilotInput {
  constructor(canvas, hooks) {
    this.keys = new Set(); this.mouseX = 0; this.mouseY = 0; this.mouseActive = false;
    this.hooks = hooks;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.hooks.onKey(k, e);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.mouseActive = true;
    });
    canvas.addEventListener('mousedown', (e) => this.hooks.onMouseDown(e));
    canvas.addEventListener('touchmove', (e) => {
      const t = e.touches[0], r = canvas.getBoundingClientRect();
      this.mouseX = ((t.clientX - r.left) / r.width) * 2 - 1;
      this.mouseY = ((t.clientY - r.top) / r.height) * 2 - 1;
      this.mouseActive = true; e.preventDefault();
    }, { passive: false });
  }
  // Returns {roll, pitch, throttleDelta} in -1..1-ish; keyboard overrides a centred mouse.
  axes() {
    let roll = 0, pitch = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) roll -= 0.85;
    if (this.keys.has('d') || this.keys.has('arrowright')) roll += 0.85;
    if (this.keys.has('w') || this.keys.has('arrowup')) pitch += 0.42;   // W / Up = climb (arcade)
    if (this.keys.has('s') || this.keys.has('arrowdown')) pitch -= 0.42;
    if (roll === 0 && this.mouseActive && Math.abs(this.mouseX) > 0.07) roll = Math.max(-1, Math.min(1, this.mouseX * 1.5));
    if (pitch === 0 && this.mouseActive && Math.abs(this.mouseY) > 0.09) pitch = Math.max(-1, Math.min(1, -this.mouseY * 1.4));
    let throttleDelta = 0;
    if (this.keys.has('shift')) throttleDelta += 1;
    if (this.keys.has('control')) throttleDelta -= 1;
    return { roll, pitch, throttleDelta };
  }
}
export const HELP_LINES = [
  'Mouse steer · A/D or ←/→ bank · W/S or ↑/↓ climb/dive',
  'Shift throttle up · Ctrl throttle down · Space drop cargo',
  'F flaps/brake · P pause · M mute · R restart · H help',
];
