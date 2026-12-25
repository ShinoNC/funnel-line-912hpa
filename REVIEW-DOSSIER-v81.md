# FUNNEL LINE — full code review request (v81)

Play: https://funnel-line-shino.pages.dev/
Repo: https://github.com/ShinoNC/funnel-line-912hpa
Entry: `game/index.html` (single file, no network). Readable split copies in `game/js/`:
- `county-map-landmarks-people.js` — world data, state, people, audio
- `route-rescue-logic.js` — input, driving, walking, winch, camera zoom, hazards
- `render-funnel-hud-screens.js` — all rendering, camera `cam()`, sky, sprites, HUD, screens; v81 override block at end

## User real-play feedback (03:25 VN 26/12/2026)
"model moves reversed completely, the upper scene is not fixed and moves all over"

## What we found + already changed in v81
1. Person sprite was always front-facing regardless of travel direction
   (walking north/east/west showed the face). v81: N=back-of-head overlay,
   E/W=profile squeeze+shear+nose, S=front; followers facing from movement
   delta; townsfolk `folkPos` dir was segment sign, not x-sign — fixed.
2. Truck/NPC car only 4 cardinal views, diagonal headings snapped up to 45°.
   v81: rotate sprite by residual heading x0.35.
3. Top of frame unstable: `skyFactor()` grew/shrank sky band by proximity
   (changing vh and shifting the whole world), cloud/treeline parallax +
   time drift, dynamic camZoom by speed (0.78-1.22), camera lean toward
   funnel, camTilt + buffet + routine shake. v81: fixed sky factor 0.42,
   fixed sky art, fixed zoom 1 in play, no funnel lean, tilt/buffet zeroed,
   shake capped 2.2.

## Please check completely
- Heading/steering math: `T.a`, steer sign, reverse steering, velocity-vector
  driving, lateral grip/slide — does the truck ever move opposite its nose?
- Walking: WASD mapping, `P.a`, escort following, winch pull directions vs
  gust arrow (screen vs world axes, SQ=0.72 ground squash).
- Camera: `cam()`, skyH, zoom, shake/tilt/buffet, HUD fixedness, resize.
- Sprite direction for every actor: player, 6 named, townsfolk, truck,
  NPC cars, bus, dog; diagonal headings.
- Any other logic bug that makes models/scene move wrong in real play.
Return: bug list with file/function, severity, exact fix. No score.
