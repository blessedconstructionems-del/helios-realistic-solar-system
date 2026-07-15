# Helios — Realistic Solar System

A cinematic, offline-capable solar system explorer rendered in pure HTML Canvas.

## Features

- Milky Way backdrop, nebulae, and starfield
- Sun corona, bloom, and surface detail
- Planets lit from the Sun with day/night terminators
- Earth continents & Moon, Mars poles, Jupiter’s Great Red Spot
- Multi-band Saturn rings, asteroid belt, meteors
- Pan, zoom, focus, and inspect each body

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Controls

| Action | How |
|--------|-----|
| Pan | Drag |
| Zoom | Scroll |
| Inspect | Click a world |
| Focus | Use the side list or **Focus body** |
| Speed / Pause | Left panel |

## Files

- `index.html` — shell & UI
- `styles.css` — observatory chrome
- `data.js` — solar system body data
- `app.js` — renderer & interaction

Built with Thaddeus Artifact Studio.
