# Static assets

Files here are served from the site root: `public/hero.jpg` is `/hero.jpg`.

Note that `next.config.ts` keeps an **allow-list** of paths the image optimizer
will accept (`images.localPatterns`). Dropping a new file in here is not enough
on its own — an unlisted path makes `next/image` throw and the page 500s.

## Third-party assets

| File       | Source                                                                     | Licence                                                                                             |
| ---------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `hero.jpg` | [Unsplash photo `1490481651871`](https://unsplash.com/photos/ab68de25d43d) | [Unsplash Licence](https://unsplash.com/license) — free for commercial use, no attribution required |

`hero.jpg` is no longer referenced by any page: the home page hero image is now
uploaded through **Site Settings → Home page**, so it comes from the Media
library like everything else. The file is kept here only so you have something
to upload while trying the layouts out.

## `samples/` — transparent product cut-outs

Three garment illustrations drawn for this project (so no third-party licence
applies), saved as PNGs with a real alpha channel:

- `tee-charcoal.png`
- `hoodie-sand.png`
- `trousers-olive.png`

They exist to show what the product grid looks like with cut-outs rather than
photographs — the card centres the whole garment on its surface instead of
cropping a photo to fill the frame, and the same file works on the white card in
the light theme and the lifted dark card without a matte edge showing.

Upload them through **Media** and attach them to a product to see it. They are
placeholders, not artwork: replace them with real cut-outs of your own stock.

Beware that "PNG" alone does not mean transparent — re-encoding a photograph as
PNG gives you colour-type 2 and no alpha at all. Check with:

```bash
file public/samples/tee-charcoal.png   # should say "8-bit/color RGBA"
```
