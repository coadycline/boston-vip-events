# Boston VIP Events & Ticket Inquiries

A one-page dashboard listing every upcoming event at **TD Garden, Gillette Stadium and Fenway Park**, with a tracker for ticket inquiries (customer, quantity, per-ticket cost and sale price, profit, and whether each one sold).

- `index.html` – the whole dashboard (no build step, no framework)
- `events.json` – the event list
- `scripts/update-events.mjs` – finds newly announced events and adds them to `events.json`
- `.github/workflows/update-events.yml` – runs that script every morning and commits any new events

## Put it online with GitHub Pages (about 5 minutes)

1. On github.com, create a new repository named something like `boston-vip-events`. **Make it Private** if your plan supports private Pages; otherwise Public is fine, since no customer data is ever stored in the repo (see below).
2. Upload everything in this folder. Click **Add file → Upload files**, drag in the *contents* of the folder (including the hidden `.github` folder), and commit.
   - On a Mac, press `Cmd + Shift + .` in Finder to show hidden folders like `.github`.
   - Or use git:
     ```bash
     cd boston-vip-events
     git init && git add . && git commit -m "Initial dashboard"
     git branch -M main
     git remote add origin https://github.com/<your-username>/boston-vip-events.git
     git push -u origin main
     ```
3. Go to **Settings → Pages**, set **Source: Deploy from a branch**, branch `main`, folder `/ (root)`, and click Save.
4. After a minute, your site is live at `https://<your-username>.github.io/boston-vip-events/`.

## Turn on the daily auto-add

1. Go to **Settings → Actions → General → Workflow permissions**, choose **Read and write permissions**, and Save.
2. Open the **Actions** tab and enable workflows if asked. Then open **Add new events** and click **Run workflow** to test it.
3. From then on it runs every morning around 8:45 AM Boston time. New events are tagged **New** on the dashboard for two weeks, and existing events are never removed, so saved inquiries keep pointing at the right event.

The script reads venue schedules from bostonevents.guide (TD Garden, Fenway Park) and gillettestadium.com. If a site changes its layout, that venue is skipped and the log in the Actions tab will say so.

## Your customer data

Inquiries are saved **in your browser only** (localStorage). They are never committed to GitHub, so they aren't visible to anyone who visits the site.

- They don't sync between devices. Use **Export CSV** to back them up and **Import CSV** to load them on another computer or phone.
- Clearing your browser's site data deletes them, so export regularly.
- Don't commit exported CSVs; `.gitignore` already blocks `*.csv`.

If you later want inquiries shared across devices or with a team, the storage functions in `index.html` (`loadInquiries` / `saveInquiries`) are the one place to swap in a hosted database such as Supabase or Firebase.

## Run it on your computer

```bash
npm run serve            # then open http://localhost:8080
npm ci && npx playwright install chromium && npm run update   # check for new events now
```

(Opening `index.html` by double-clicking won't load `events.json`; use the local server or GitHub Pages.)
