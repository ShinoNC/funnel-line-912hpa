# FUNNEL LINE: 912 hPa

An open-world storm-rescue game. A black tornado funnel is on the ground
in a 10 km farming county, and six named people are trapped — MARA at
her dead school bus, ELIAS in the lookout tower, JUNE at the farmhouse,
TOMAS on the diner roof, PRIYA at the radio mast, SAM at the windmill
farm. Cross the county by rescue truck and on foot, walk each person
out to the truck, and drive them to the town hall storm cellar before
the funnel reaches them.

The forecast wind band is drawn on your map: every route trades
distance against exposure. Shortcut through the band and the wind can
wreck the truck; detour on the roads and the cell may die first.

- 5 storm cells (the last at 912 hPa, one at night), 27 tasks:
  named rescues, probe deployments, town warnings, supply runs
- 12 labelled landmarks: water tower, grain silo, lookout, diner,
  church, motel, windmill, radio mast, fairground, depot, bridge,
  town hall cellar
- County board between cells: 6 upgrades (engine, mud tires, storm
  plating, Doppler radio, crew cab, light bar) bought with rescue money
- County report after every cell with a grade and every name accounted
  for; a county verdict after cell 5
- Stop beside a trapped person and PULL against the gust arrow
  (hold the opposite WASD/arrow; the gust veers, so the pull key
  changes) to winch them in. Each person's debris weighs
  differently — ELIAS 60 kg of fence comes quick, PRIYA 180 kg of
  mast cables loads the cable fast. SPACE anchors in the red;
  holding through a surge snaps the cable and forces you to
  reposition. Or press E to walk them out on foot
- Roads change mid-drive: a fallen power line blocks a stretch
  outright, or it floods deep — U-turn and check the map (M);
  the road detour re-routes around the blockage. Flood water and
  wind-shear corridors fight the steering: counter-steer the slide
- Cel-shaded storm-poster art: flat colour, one hard shadow step,
  ink outlines, long south-east cast shadows, no fog. People,
  vehicles and landmarks share one oblique view and light source
- Progress saves between cells (localStorage): CONTINUE on the
  title screen resumes at the county board
- N toggles the orange route line — navigating by road signs alone
  pays a sign-nav bonus on delivery
- Controls: WASD/arrows drive and walk, E talk / enter truck,
  SHIFT boost or sprint, SPACE brake / winch anchor, M county map,
  L map labels,
  N route line, P pause, H help
- Content length, honestly: 5 cells, 27 tasks, 12 landmarks,
  6 named people, 6 upgrades. Cell clocks sum to 38 minutes;
  a first full campaign is about 35–50 minutes of distinct play.
  That is NOT two hours of distinct content. S-grade replays,
  sign-navigation runs and upgrade-order choices extend engaged
  play, but they repeat the same county and tasks

Static files, no network. Open `game/index.html` in a desktop browser.
Source is split by job: `game/js/county-map-landmarks-people.js`
(world data), `game/js/route-rescue-logic.js` (input, driving,
escort, funnel), `game/js/render-funnel-hud-screens.js` (drawing).
