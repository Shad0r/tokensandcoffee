# tokensandcoffee

Static site for tokensandcoffee.com, deployed on Cloudflare Pages via the Git integration (production branch `main`).

- `public/` is the build output directory (no build command).
- `functions/api/` holds Pages Functions: `guest-pitch` (POST form, notifies Telegram) and `latest-youtube` (JSON feed of latest videos). `_lead.js` is a shared helper, not a route.
- `public/_redirects` and `public/_headers` replace the old `vercel.json` (the legacy `/tokensandcoffee/*` path rewrite and security headers).
- Secrets (set in Pages, never committed): `TELEGRAM_BOT_TOKEN`, `NEIL_TELEGRAM_CHAT_ID`.
- `npm run verify` runs static sanity checks on the pages.
