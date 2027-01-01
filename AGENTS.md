# Digital wardrobe

A Next.js app that shows one person's closet. The words Item, Outfit, Build, Style, Gap, Verdict and Wear are defined in `GLOSSARY.md`. `docs/adr/0001-closet-in-files-feedback-in-database.md` explains what is stored where.

The repo is **public**. Original phone photos contain GPS coordinates, so never commit them or copy them into this folder.

## Add an Item

1. Make a cutout: a PNG with a real transparent background, front view, the whole piece in frame, no shadow. Save it in `closet/cutouts/` as `<ID>-<short-name>.png`. Git ignores that folder.
2. Add one line to `closet/items.json`. Shorts use type `pants`; anything under 70 cm gets its own Shorts shelf. Use the next free ID: `T` tops and T-shirts, `P` pants, `O` layers, `S` shoes, `A` accessories.

   | Field | Meaning |
   |---|---|
   | `type` | `tshirt`, `top`, `layer`, `pants`, `shoes` or `accessory` |
   | `name`, `colour`, `cut` | Short and plain, in sentence case. Leave brand names out of `name`. |
   | `lengthCm` | Real height of the piece as it appears in the cutout. Sets its size on screen. For shoes, use the height of the pair as pictured, about 23. |
   | `lengthBasis` | `measured`, `photo estimate` or `assumed` |
   | `size`, `fabric`, `details` | Optional. Leave out anything you don't know. |
   | `warm` | `true` for lined or heavy pieces. Keeps them out of hot-weather Outfits. |
   | `longSleeve` | `true` for full sleeves on a hoodie, sweatshirt or shirt. Keeps the sleeves visible when it is tucked. |
   | `wearUnder` | `true` for a long sleeve that shows under a T-shirt |
   | `added` | The day you add it, such as `2027-01-01`. Use one date for the whole batch. The latest date gets the New label in the app. |
   | `image` | File name in `closet/cutouts/` |

3. Run `npm run closet`. It makes the small images in `public/items/`, finds each colour and checks every file. Fix whatever it reports.
4. If the new Item fills a Gap, replace the Gap's ID with the Item's ID in `closet/outfits.json` and in other Gaps' `pairs`, then delete the Gap.
5. Check the `why` text in `closet/gaps.json`. Some of it counts pieces, such as "You own 35 tops".

## Style new Outfits

1. Run `npm run feedback` to see likes, passes, wears and Builds. It needs `DATABASE_URL` in `.env.local`.
2. Look at the images before pairing pieces. Names alone aren't enough.
3. Add lines to `closet/outfits.json`. `top` and `bottom` are required. Set `added` to the same date as the clothes the batch was made for. `under`, `over`, `beside`, `accessory`, `shoes` and `tucked` are optional. Each piece is an Item ID or a Gap ID. Prefer shoes that are owned.
4. `why` says why it works in one sentence, and `tip` says how to wear it in one sentence.
5. Never rename or reuse an Outfit `id`. Verdicts and Wears point to it.
6. Run `npm run closet`.

## Before pushing

Run `npm run closet`, `npm run typecheck` and `npm run build`. Then run `git status` and confirm no original photos or cutouts are staged. A push to `main` updates the live site once Vercel is connected.
