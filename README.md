# Shopping List Server

A simple Node.js and Express shopping list web app that stores items in a local JSON file.

## What's Inside

- `server.js` — Express server serving static files and `/api/items` and `/api/summary` endpoints.
- `public/` — Frontend HTML (`index.html`), JavaScript (`script.js`), and styles (`style.css`).
- `data/items.json` — Local JSON file storing the shopping list items.
- `test-api.js` — Basic API test script (`npm run test-api`).
- `package.json` — Project dependencies and npm scripts.

## How to Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.
