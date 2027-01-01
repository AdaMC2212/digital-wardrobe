# Digital wardrobe

My closet on my phone: what I own, what to wear, and what to look for next.

- **Outfits:** full-screen posters sorted by Style, plan and weather, including what is new and what you can wear with only the clothes you own. Like, pass or log a wear.
- **Closet:** every piece on a rail that turns to face you as you swipe.
- **Build:** swipe tops and pants separately, keep one and shuffle the other, then save it.
- **Gaps:** what's missing, ranked by how many outfits it would complete or create.

There is no AI in the app. Outfits are styled outside it and saved in `closet/`.

## Run it

```bash
npm install
npm run dev
```

Without a database, likes and saved outfits stay in the browser.

## Put it on Vercel

1. In Vercel, choose **Add New > Project** and import this repo. The default settings work.
2. In the project, open **Storage**, add **Neon** and connect it to the project. This sets `DATABASE_URL`.
3. Redeploy. The tables are created on first use.
4. On your phone, open the site and choose **Add to Home Screen**.

Today, History, the Scoreboard and all feedback are public. With a database connected, only the owner can change feedback or save outfits. Existing browser data stays on the original device until the owner imports it.

Set separate random OWNER_KEY and PUBLISH_KEY values (at least 32 characters each) in production environment variables. Sign in at the bottom of Today with OWNER_KEY. The Mac runner uses PUBLISH_KEY as a bearer credential for POST /api/daily. Never commit these values. The daily endpoint accepts only today's Malaysia date, owned items and predefined occasion labels. The database enforces one recommendation per stylist and unique top/bottom pair per date.

To read feedback on your computer, put `DATABASE_URL` in `.env.local` and run `npm run feedback`.

Instructions for adding clothes and styling outfits are in [AGENTS.md](AGENTS.md).

Alternatively set WARDROBE_VERIFIERS to the SHA-256 hex digests of separate, randomly generated 256-bit owner and publisher keys, separated by a colon in that order. The publisher can also read /api/backup, a consistent application data snapshot excluding sessions.
