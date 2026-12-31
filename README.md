# Digital wardrobe

My closet on my phone: what I own, what to wear, and what to look for next.

- **Outfits:** full-screen posters sorted by Style, plan and weather. Like, pass or log a wear.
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

Anyone with the link can view the site and change likes or saved outfits.

To read feedback on your computer, put `DATABASE_URL` in `.env.local` and run `npm run feedback`.

Instructions for adding clothes and styling outfits are in [AGENTS.md](AGENTS.md).
