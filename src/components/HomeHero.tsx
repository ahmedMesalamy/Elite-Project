import Image from 'next/image'

import type { HeroSize } from '@/lib/layout'
import type { SiteContent } from '@/lib/site-settings'

/**
 * How much of the fold the hero takes.
 *
 * Two measurements per size, because the hero has two shapes: a banner sets a
 * minimum height (the copy sits inside it, so it needs floor space), while the
 * framed variants set an aspect ratio (the image sits beside or above the copy,
 * so it needs proportions). They move together — a shop choosing "tall" means
 * it whichever arrangement it is using.
 */
const HERO_SIZES: Record<HeroSize, { banner: string; band: string; beside: string }> = {
  compact: {
    banner: 'min-h-[16rem] sm:min-h-[19rem] lg:min-h-[21rem]',
    band: 'aspect-[21/9] lg:aspect-[3/1]',
    beside: 'aspect-video lg:aspect-3/2',
  },
  standard: {
    banner: 'min-h-[22rem] sm:min-h-[26rem] lg:min-h-[30rem]',
    band: 'aspect-video lg:aspect-[21/9]',
    beside: 'aspect-5/4 sm:aspect-video lg:aspect-4/3',
  },
  tall: {
    banner: 'min-h-[28rem] sm:min-h-[34rem] lg:min-h-[40rem]',
    band: 'aspect-4/3 lg:aspect-video',
    beside: 'aspect-4/5 sm:aspect-4/3 lg:aspect-square',
  },
}

/**
 * The top of the home page: eyebrow, headline, sub-headline, and — if Site
 * Settings has one — an image, in whichever of four places the editor chose.
 *
 * With no image the markup is exactly what it was before images existed here:
 * three stacked lines of copy, no grid, no empty frame holding space for a
 * picture that was never uploaded.
 */
export function HomeHero({ hero, size }: { hero: SiteContent['hero']; size: HeroSize }) {
  const { image, imagePosition } = hero
  const heights = HERO_SIZES[size]

  // `background` reads white-on-photo and needs its own treatment, so it is
  // handled whole rather than threaded through the shared arrangement below.
  if (image && imagePosition === 'background') {
    return (
      <section className="relative isolate mb-8 overflow-hidden rounded-card sm:mb-10">
        <Image
          src={image.url}
          alt={image.alt}
          fill
          sizes="(min-width: 1280px) 1280px, 100vw"
          priority
          className="-z-10 object-cover"
        />
        {/* A scrim, not a flat wash: the copy sits at the bottom, so the
            darkening is heaviest there and reaches nothing at all by the top.
            Without it the headline is legible over a dark image and invisible
            over a bright one, and the editor cannot be asked to only ever
            upload dark photographs.

            It now clears to fully transparent rather than to a faint tint,
            which is what a cut-out needs: an image with no background of its
            own was picking that tint up across its whole height and arriving
            as a grey panel. Only the strip under the text darkens at all. */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/85 via-stone-950/40 via-45% to-transparent"
        />
        <div className={`flex flex-col justify-end p-6 sm:p-10 ${heights.banner}`}>
          {/* Fixed light colours rather than theme-aware ones: this text is on
              top of a darkened photograph in both themes, so it is the image
              it needs contrast against, not the page. */}
          <p className="text-xs tracking-[0.2em] text-white/80 uppercase">{hero.eyebrow}</p>
          <h1 className="mt-3 max-w-2xl font-serif text-3xl leading-[1.1] text-balance text-white sm:text-4xl sm:leading-[1.05] md:text-5xl">
            {hero.heading}
          </h1>
          <p className="mt-4 max-w-xl whitespace-pre-line text-white/90">{hero.subheading}</p>
        </div>
      </section>
    )
  }

  const copy = (
    <div>
      <p className="text-xs tracking-[0.2em] text-stone-500 uppercase dark:text-smoke">
        {hero.eyebrow}
      </p>
      {/* The heading is editable copy, so it can be any length in either
          language — `text-balance` keeps a phone-width wrap from stranding a
          single word on the last line. */}
      <h1 className="mt-3 font-serif text-3xl leading-[1.1] text-balance text-stone-900 sm:text-4xl sm:leading-[1.05] md:text-5xl dark:text-stone-50">
        {hero.heading}
      </h1>
      <p className="mt-4 max-w-xl whitespace-pre-line text-stone-600 dark:text-stone-300">
        {hero.subheading}
      </p>
    </div>
  )

  if (!image) {
    return <section className="pb-8 sm:pb-10">{copy}</section>
  }

  // `beside` is the only arrangement where the image shares a row with the
  // copy, so it is the only one that needs a grid — and on a phone there is no
  // room to sit beside anything, so it stacks image-first like `above`.
  if (imagePosition === 'beside') {
    return (
      <section className="pb-8 sm:pb-10">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="order-2 lg:order-1">{copy}</div>
          <Frame image={image} className={`order-1 lg:order-2 ${heights.beside}`} />
        </div>
      </section>
    )
  }

  // `above` and `below` differ only in which side of the copy the band falls,
  // which is source order — so they share everything else.
  return (
    <section className="flex flex-col gap-8 pb-8 sm:gap-10 sm:pb-10">
      {imagePosition === 'above' && <Frame image={image} className={heights.band} />}
      {copy}
      {imagePosition === 'below' && <Frame image={image} className={heights.band} />}
    </section>
  )
}

/**
 * The image itself, with nothing behind it.
 *
 * No surface colour and `object-contain`, both for the same reason: a hero
 * image here is usually a cut-out on a transparent background, and either of
 * the alternatives ruins one. A tinted surface fills the transparent areas in,
 * so the cut-out arrives sitting on a visible card; `object-cover` crops it to
 * the frame's shape, so a garment loses its edges. Together they made every
 * PNG look like a photograph of itself on a grey rectangle.
 *
 * Letterboxing is what `contain` costs, and it costs nothing here precisely
 * because there is no background: unused space in the frame is just the page,
 * so a photograph simply appears at its own proportions rather than inside a
 * box that does not fit it.
 */
function Frame({
  image,
  className,
}: {
  image: NonNullable<SiteContent['hero']['image']>
  className: string
}) {
  return (
    <div className={`relative ${className}`}>
      <Image
        src={image.url}
        alt={image.alt}
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        priority
        className="object-contain"
      />
    </div>
  )
}
