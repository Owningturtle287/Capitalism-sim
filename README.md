# Capitalism · Living Worlds

A mobile-friendly economic sandbox that starts with a woman and a man in an unsettled river valley. They arrive with empty hands, no shelter, and no currency.

[Open the game](https://owningturtle287.github.io/Capitalism-sim/) · [Build and deployment runs](https://github.com/Owningturtle287/Capitalism-sim/actions)

## Play

- Press **Play** to start the clock. Use **5×** or **20×** to follow longer changes in the settlement.
- Follow the founders in **Settlement watch**. They gather food and materials, build a shared shelter, craft tools, and learn to farm. Households grow over the following years. A settlement can issue its first currency after a food surplus supports enough residents.
- Drag or pinch on the world map, or use the zoom controls. With the map focused, use the arrow keys to pan, **+** and **−** to zoom, and **Home** to reset.
- Use **People** to see why a citizen chose an activity, **Economy** to track stock and trade, and **Policy** to change the sales tax that funds food relief.
- Use **Save** for the current browser, or **Settings → Export save** for a backup. The game can open earlier version-one saves. **Settings → New world** starts a two-founder game.

## Install on iPhone

1. Open the Pages URL in Safari.
2. Tap **Share → Add to Home Screen**. Enable **Open as Web App** if Safari offers it.
3. Open the game once while online to cache the files for offline play.

The save lives in browser storage, so export a backup before clearing site data.

## Local development

Serve the repository over HTTP with `python3 -m http.server 8000` and run the tests with `node --test tests/*.test.mjs`. The GitHub Actions workflow tests the code and publishes the static files to GitHub Pages when the repository enables Pages deployment from Actions.

- `sim.mjs` manages seeded decisions, the economy, and save migration.
- `map.mjs` draws the terrain, settlement art, people, and animations.
- `app.mjs`, `index.html`, and `styles.css` provide the inspectors, interface, and controls.
- [Behavioral model](docs/BEHAVIOR.md) describes the assumptions behind the simulation.
