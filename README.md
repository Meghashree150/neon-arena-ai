# NeonX

## Windows desktop app

The native Windows version is in [desktop](desktop/README.md). Download and open
`desktop/NeonX.exe` on Windows. The source and build script are included in the
same folder. The executable requires the Windows .NET Framework and is unsigned.

The browser edition remains available below.

A browser-based AI arcade with an animated arena, predictive rivals, three game modes, player progression, achievements and local score history.

## Run locally

Install Node.js 20 or later. Open this folder in VS Code and run:

```sh
npm start
```

Open http://localhost:3000. No third-party packages or API keys are required. Set the `PORT` environment variable to use another port.

## Play

Select a mode and difficulty, then choose **Start game**. Move with WASD, arrow keys or the touch controls. Collect cyan cores and avoid pink rivals. Each hit costs one health point, with a short protection period afterward. The rivals pursue the player using predicted movement, with different reaction times and speeds by difficulty. Their speed increases during a run.

- **Core Rush** gives you 90 seconds to collect cores.
- **Survival** awards points for time alive and runs for up to 60 seconds.
- **Time Trial** gives you 45 seconds to collect cores.

Scores, settings and achievements are stored in the current browser. The leaderboard contains that browser's runs and is not shared between players or devices.

## Tests

```sh
npm test
```

## Deploy on Render

1. Push this folder's contents to a GitHub repository.
2. In Render, create a Blueprint from that repository and select `render.yaml`.
3. Apply the Blueprint. Render installs the project and starts the Node web service.
4. Open the public URL shown by Render. The health endpoint is `/health`.

For a manual web service, use `npm install` as the build command and `npm start` as the start command. Render supplies `PORT` automatically. The included Blueprint specifies the free plan, subject to Render availability and account limits.

## Project structure

- `server.js` serves the app and health endpoint.
- `public/engine.js` contains the game simulation and rival behavior.
- `public/app.js` handles rendering, controls and player records.
- `public/styles.css` and `public/index.html` define the interface.
- `test/engine.test.js` covers core game behavior.
