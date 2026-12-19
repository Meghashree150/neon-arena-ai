# NeonX AI Arcade

Play NeonX in your browser. The website includes three game modes, predictive AI rivals, dash, shield and magnet power-ups, a live HUD, achievements and local score history.

## Play online

Open [NeonX on Render](https://neon-arena-ai.onrender.com). No download is needed.

## Run the website locally

Install Node.js 20 or later, then run `npm start` from this folder and open http://localhost:3000.
Run `npm test` to check the game simulation.

## Controls

- WASD or arrow keys move.
- Shift activates a dash.
- Space starts or pauses a run.
- On touch devices, use the on-screen direction and dash buttons.
- Collect cyan cores. Gold shields absorb one hit and purple magnets attract nearby cores.

Scores and settings are stored in the current browser. The leaderboard shows that browser's runs.

## Deployment

The website runs as a Node web service on Render. The included `render.yaml` specifies the build and start commands and the `/health` endpoint. Deploy changes from the GitHub main branch through the Render dashboard.

## Website files

- `server.js` serves the website.
- `public/engine.js` contains game simulation and rival behavior.
- `public/app.js` handles rendering, controls and player records.
- `public/logo.svg` and `public/mark.svg` contain the NeonX branding.
- `test/engine.test.js` covers the game mechanics.
