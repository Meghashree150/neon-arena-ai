# NeonX AI Arcade

Play NeonX in your browser. The website includes four arena modes, five unlockable campaign levels, four mini games, predictive AI rivals, power-ups, music, achievements and local score history.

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

## Campaign and mini games

Choose Campaign in the arena and collect the displayed number of cores before time expires. Clearing a level unlocks the next.

Core Rush advances a wave every three cores. Rivals become faster and additional opponents appear up to six.

Open Mini games to play Pulse Memory, Target Sprint, Arrow Rush or Color Match. Follow the on-screen instructions for each game. Arrow Rush accepts arrow keys or WASD. Color Match uses keys 1–4 to select the ink color. Each game displays your best score.

Use the music button in the top bar to start or stop the soundtrack. Settings lets you choose Pulse Circuit, Aurora Drift or Arcade Rush and adjust the volume. Music starts after you press the button.

## Deployment

The website runs as a Node web service on Render. The included `render.yaml` specifies the build and start commands and the `/health` endpoint. Deploy changes from the GitHub main branch through the Render dashboard.

## Website files

- `server.js` serves the website.
- `public/engine.js` contains game simulation and rival behavior.
- `public/app.js` handles rendering, controls and player records.
- `public/minigames.js` contains Pulse Memory and Target Sprint.
- `public/extra-games.js` contains Arrow Rush and Color Match.
- `public/music.js` generates the looping soundtracks in the browser.
- `public/logo.svg` and `public/mark.svg` contain the NeonX branding.
- `test/engine.test.js` covers the game mechanics.
