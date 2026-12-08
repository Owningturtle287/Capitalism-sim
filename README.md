# Capitalism · Living Worlds
**Early access 0.1 — a mobile-first autonomous economic sandbox.**

[Open the game (after first successful deployment)](https://owningturtle287.github.io/Capitalism-sim/) · [Actions](https://github.com/Owningturtle287/Capitalism-sim/actions)

## Play
The world begins paused, with 48 citizens across three settlements. Press Play, choose a speed, pinch to zoom, drag to pan, and tap a person or building to inspect it. Explore the world layers, local commodity markets, businesses, tax policy and transaction log. Save locally or export a backup from Settings.

## iPhone installation
1. Repository Settings → Pages → Build and deployment → Source → GitHub Actions.
2. Actions → Test and deploy iPhone web app → Run workflow on main, if not already running.
3. When deployment succeeds, open the Pages URL in Safari, choose Share → Add to Home Screen, enable Open as Web App if available, then Add.

No paid Apple developer account or native signing is required. This is a PWA, not an App Store binary. Offline assets are cached on successful first load; local saves may be lost if Safari storage is cleared.

## Implementation
- sim.mjs: seeded, deterministic agent simulation, local markets, wages, inventory, business formation, property, sales tax, relief, inheritance, births and deaths. Money represented as integer cents; ordinary payments conserve currency.
- app.mjs: Canvas 2D rendering, touch controls, inspectors, overlays, and save management.
- index.html: mobile-first layout and safe-area insets.
- docs/BEHAVIOR.md: research-informed IQ and Big Five model; assumptions and limitations.
- tests/sim.test.mjs: deterministic, accounting and snapshot regression tests.
- .github/workflows/pages.yml: tests, icon generation, static build and Pages deployment.

## Local development
Serve the repository with a local HTTP server (for example python3 -m http.server 8000). Run node --test tests/*.test.mjs with Node 22. The deployment workflow generates PNG icons; the offline cache expects those icons in the deployed build.

## Limitations and next milestone
The initial simulation has four commodities, four firm types, a basic local market, simplified daily activities, and a 600 lifetime-agent cap. Currency is issued at initialization, even before agriculture. Some primary production is simplified rather than fully tile-accounted. Resource transport, formal schools, roads, contracts, industry, banking, stock markets, detailed government and millions of agents are future milestones. Browser/device performance has not yet been benchmarked. Behavioral coefficients are game-design choices informed by research, not validated economic predictions.

Next: physical supply chains, improved job matching, inter-settlement trade, household housing, building construction inputs, and firm solvency/closure.
