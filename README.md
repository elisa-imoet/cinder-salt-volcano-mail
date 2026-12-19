# Cinder & Salt — Volcano Mail Run

A complete original flight game in the browser. Pilot the red mail biplane between
volcanic islands at golden hour: thread glowing target rings past Mount Cinder's
smoking crater, drop supply crates onto stranded boats off Harbour Town, light the
storm beacons at dusk, then grease a precision landing on the Saltwick numbers.
Fuel, cargo weight, wind gusts and airframe damage turn every sortie into
decisions — stall if you climb too slow, overspeed if you dive too long, and the
PAPI lights judge your glidepath before the grade (Butter / Smooth / Firm / Hard)
judges your touchdown.

Play: `node serve.ts`, then open http://localhost:8080. Mouse steers, A/D or arrow
keys bank, W/S climb and dive, Shift/Ctrl work the throttle, Space drops cargo,
F toggles flaps, P pauses, M mutes, R restarts, H shows help. Four missions with
different goals plus free flight, big lit ALT/SPD/HDG instruments, a compass strip,
WebAudio synth engine/wind/chimes, fully offline static files under `game/` with no
build step and no network requests. Every island, house, palm, boat and cloud is
drawn in code; there are no external assets or fonts.

Source split by job: `game/src/world.js` (archipelago, terrain, runways, skies),
`game/src/missions.js` (four sorties + landing grades), `game/src/physics.js`
(flight model: energy, stall, gusts, fuel, damage, landing detection),
`game/src/render.js` (pseudo-3D chase view: sea, islands, volcano, rings, PAPI),
`game/src/aircraft.js` (the biplane), `game/src/hud.js` (lit instruments),
`game/src/input.js` (keyboard + mouse), `game/src/audio.js` (synth sound),
`game/src/main.js` (state, objective flow, overlays).

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/elisa-imoet/cinder-salt-volcano-mail/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/elisa-imoet/cinder-salt-volcano-mail/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Built for make.fun — join with referral code `4thhf8ms`.
