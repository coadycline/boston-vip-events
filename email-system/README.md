# Seats To Suites email system

Black, gold and white email campaigns that match seatstosuites.com, plus a builder so you never have to edit code.

**Start here:** open `builder/index.html` in any browser. It's one file that works on a phone or computer.

| You want | It's in |
|---|---|
| The email builder | `builder/index.html` |
| Master template and 8 campaigns, for each platform | `templates/` |
| Plain-text versions | `text/` |
| Phone and desktop previews | `previews/index.html` |
| Brand style guide | `style-guide.html` |
| 5 subject lines and preview texts per campaign | `docs/subject-lines.md` |
| How to import and send | `docs/import-guide.md` |
| Checklist before sending | `docs/pre-send-checklist.md` |
| What was checked against your website | `docs/brand-audit.md` |
| Photos and logo, sized for email | `assets/images/` |
| Source | `src/`, `scripts/`, `settings.mjs` |

## Before your first send

1. **Add your mailing address.** Marketing email must show one by law, and none is published on your site.
2. **Confirm every event.** The ones in the templates came from your live calendar on December 31, 2026. They're examples, not claims that you have seats.

## For developers

One engine (`src/engine.mjs`) makes the templates and runs inside the builder, so both always match. No dependencies to install.

```bash
npm run build
```

```bash
npm run check -- --links
```

`npm run previews` and `node scripts/test-builder.mjs` need Playwright with Chromium. `src/events.json` is a snapshot of the public event calendar.

This repository is public. Don't commit subscriber lists or builder backup files.
