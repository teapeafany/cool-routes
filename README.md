# Cool Routes — interactive prototype

Web build of the Cool Routes redesign (Team GATA × NO-HEAT) inside an iPhone 16 Pro frame.
The screen is **402 × 874 pt**, the size of the Figma frames, and every screen is laid out from measurements of those frames.

## Run

```bash
npm install
npm run dev        # opens http://localhost:5173
```

The window scales the phone to fit. The panel on the left jumps straight to any flow; hide it with **Hide panel**.

## Flows that work end to end

| Area | What works |
| --- | --- |
| Onboarding | Launch → splash → sign-up with validation, the “missing fields” alert and the location permission alert → Personalize (choices pre-enable map layers) → How your route is scored → 7-step spotlight tour |
| Map | Drag to pan, scroll or pinch to zoom, locate to recenter. Map options: mi/km, °F/°C, Light / Dark / Satellite, and toggles for tree shade, fountains, transit and buildings. Tap a fountain or stop for a callout |
| Start your journey | Search with a clickable iOS keyboard (a physical keyboard also works), use current location, choose from map (drop a pin), swap ends, mode, priority |
| Your journey | Up to 3 scored routes (an alternative only appears if it really is cooler or greener than the shortest). Tap a card or a grey line on the map to select it. Drag the grabber to collapse the sheet |
| Navigation | Simulated walk with a heading-up camera, live turn instructions, distance and time left, progress bar, recenter after panning, and an arrival state. **Tap the instruction card to skip to the next turn** |
| Plan | Upcoming Plans → Plan Ahead (name, location, Leave Now / At / Arrive By, scroll wheel, heat bar you can drag) → routes → preview with **2D / 3D** → Save Route (adds to Saved and Upcoming) → Begin Navigation |
| Saved | Search, sort, mini-map thumbnails, tap to preview, tap the bookmark to remove |
| Profile | Not designed in Figma yet. A skeleton with account info, preferences, a tour replay and log out |

## Project map

```
src/
  styles/tokens.css        ← colours, radii, shadows, type, layout constants (sync with Figma variables here)
  components/
    Device.jsx, StatusBar.jsx
    Icons.jsx              ← custom glyphs + lucide re-exports (swap for Figma components)
    ui/                    ← Button, Chip, Field, Toggle, Segmented, Sheet, IOSAlert, Toast…
  state/AppContext.jsx     ← single store; action names mirror the Figma interactions
  map/
    world.js               ← street grid, blocks, buildings (heights), trees, fountains, transit, places
    routing.js             ← candidate paths scored for shade / building shade / length; turn-by-turn
    MapView.jsx, map.css   ← camera (CSS variables), 2D⇄3D, layers, projected marker overlay
  lib/weather.js           ← placeholder heat model + heat-bar colour ramp
  screens/
    onboarding/  main/ (shell, tab bar, tour, nav simulation)  map/  plan/  saved/
```

### Map rendering notes
- The camera is five CSS variables (`--cx --cy --zoom --tilt --rot`) plus `--k`, the 3D amount, on `.map-stage`. They are registered with `@property`, so 2D⇄3D, fit-to-route and recenter are pure CSS transitions.
- Buildings are real CSS 3D boxes whose height is `--bh × --k`. Trees lift onto trunks in 3D.
- Pins, route labels and POIs live in a 2D overlay. Each frame they are projected with the same maths as the stage, so 3D buildings never clip them.
- To use real data, swap `world.js` and `routing.js` for OSM / UTCI / NDVI responses. Screens only read `routes[]`, where each route has `{ pts, minutes, miles, tempF, greenery, kind, letter }`.

## Placeholders to replace
- `src/assets/*`: the splash forest and both logos are the Figma SVG exports. The avatar and satellite thumbnail are still 1× crops from the PNGs, so export those at 2× and drop them in with the same names.
- Fonts use SF Pro where it is installed (macOS) and fall back to Inter.
- The temperature forecast in `lib/weather.js` and the route metrics are modelled, not live.

## Small deviations from the frames
- Selected chips use a teal tint and outline, because the frames only show unselected chips.
- The preview card includes a back chevron, because the frame has no way back.
- Navigation keeps **End route** on arrival, matching the frame.
- The “iteration evidence” frames are not built. The top-row flows are.
