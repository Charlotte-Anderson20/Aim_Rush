# AimRush — Click Accuracy & Speed Test

AimRush is a responsive browser-based aim challenge built with React and JavaScript. Complete 30 targets as quickly and accurately as possible. Runs are measured from real browser timing APIs; scores are never fabricated.

## Features

- **Three classic difficulties plus Adaptive**
  - Easy: 58px targets
  - Normal: 42px targets
  - Hard: 28px targets
  - Adaptive: targets gradually shrink as the run progresses
- **30-target challenge** with a randomly positioned target after every successful hit.
- **Boundary-safe positioning**: targets are placed entirely inside the playfield.
- **Mouse and touchscreen input** using pointer events.
- **Performance metrics**: total completion time, average acquisition time, fastest hit, slowest hit, missed clicks, accuracy, and targets completed.
- **High-resolution timing** with `performance.now()` and `requestAnimationFrame()`.
- **Personal best** saved locally in browser `localStorage`.
- **Restart and responsive layout** for desktop, tablet, and mobile.
- No public leaderboard, accounts, server, or synthetic scores.

## Requirements

- Node.js 18.18+ (Node 20 LTS recommended)
- npm 9+

## Local development

```bash
# 1. Extract the project archive and enter the folder
cd aimrush

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

Vite prints a local URL (normally `http://localhost:5173`). Open it in a modern browser.

## Production build

```bash
npm run build
npm run preview
```

The optimized static site is written to `dist/`.

## Tests

Vitest is configured with the jsdom environment and Testing Library matchers.

```bash
# Watch mode
npm test

# One-time test run
npm run test:run
```

Unit tests cover:
- Score calculations and empty-session edge cases
- Millisecond formatting and elapsed-time calculations from high-resolution timestamps
- Target positioning bounds
- Adaptive target sizing
- Personal-best storage, replacement rules, and malformed storage data

## How scoring works

- A target acquisition time is measured from the moment a target is created until its pointer-down event.
- Total completion time is measured from the start action until the final target is hit.
- Average, fastest, and slowest acquisition times are derived only from measured successful hits.
- A miss is a pointer-down inside the playfield that does not land on the target.
- Accuracy is `successful hits / (successful hits + missed clicks) × 100`.
- Personal best compares total completion time. The saved record includes the difficulty and measured accuracy.

## Project structure

```text
aimrush/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── styles.css
    ├── gameLogic.js
    ├── testSetup.js
    └── __tests__/
        └── gameLogic.test.js
```

## Notes

- Best scores are stored only in the current browser profile under `aimrush-best-v1`.
- Clearing site data or using a different browser/device will reset the local record.
- No data is sent to a server.
- The footer displays **Powered by Codyza**.
