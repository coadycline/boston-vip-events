# SeatsToSuites redesign

Next.js front end for seatstosuites.com, laid out after the "Conclave" Framer template and rebuilt in black and gold with the live site's copy.

    npm install && npm run dev

## Moving it into the live app

- `components/`, `app/globals.css` and `public/img/` carry the design.
- `lib.js` → `getEvents()` reads `data/events.json`, a snapshot of the live calendar taken Dec 27, 2026. Replace it with the live query; the event fields are the same. Keep `cleanEvents()`: it hides add-ons (souvenirs, court passes) and repeat listings.
- The forms post to `/api/inquiry` and `/api/signup` with the same fields as the live site. Those routes are not in this folder, so sending fails here with a visible error.
- `/partners`, `/api/mcp` and the exit popup stay in the live app and are not rebuilt here.
