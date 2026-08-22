import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // The Dockerfile builds a runner image out of `.next/standalone` — a
  // self-contained server bundled with only the `node_modules` the traced
  // entrypoints actually reach. Without this, `next build` never emits that
  // directory and the image build fails on the `COPY` that expects it.
  //
  // Additive for everyone else: a local `next build` gains the folder and is
  // otherwise unchanged, since `next start` keeps reading the normal output.
  //
  // Off when a build adapter is packaging the output, which is how Vercel
  // builds — it sets `NEXT_ADAPTER_PATH` and turns the build into its own
  // deployment format, so a standalone server there is dead weight. As of Next
  // 16.3.1 it is worse than dead weight: under an adapter the Turbopack build
  // stops emitting `.next/next-server.js.nft.json`, the standalone step reads
  // that file with no fallback, and the deploy fails on `ENOENT ...
  // next-server.js.nft.json` right after `Running onBuildComplete`.
  output: process.env.NEXT_ADAPTER_PATH ? undefined : 'standalone',
  // Uploads are served by Payload from `/api/media/file/...`, which means they
  // come out of the Node process on every request — and Payload sends them with
  // no `Cache-Control` at all, so browsers fall back to heuristic caching and
  // re-fetch them far more often than a product photo warrants.
  //
  // A day of freshness with a week of stale-while-revalidate: a replaced upload
  // is picked up within a day, and in the meantime nobody waits on the network
  // for an image the browser already has. Not `immutable`, because Payload will
  // reuse a filename if the old file is deleted first, and an immutable response
  // would pin the wrong bytes in every cache that saw it.
  async headers() {
    return [
      {
        source: '/api/media/file/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ]
  },
  images: {
    // How long an *optimized* variant stays cached. The default is four hours,
    // after which the server re-encodes an image that has not changed. The
    // optimizer keys on the source URL, and Payload gives each upload its own
    // filename, so a longer life does not risk serving one image's bytes for
    // another.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Uploads once Vercel Blob is holding them. `toMediaSrc` only strips our
    // own origin, so a blob URL arrives at next/image absolute and on another
    // host — which the optimizer refuses unless the host is listed here.
    //
    // `*` is one subdomain, not any number: this matches the store id Vercel
    // puts in front of `.public.blob.vercel-storage.com` and nothing deeper.
    // Naming `protocol` and `pathname` keeps the implied `**` off both — an
    // omitted field is a wildcard, which would widen this past the bucket.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
        pathname: '/**',
      },
    ],
    // An allow-list, so anything not named here is refused outright rather than
    // optimized — which is why adding a file to `public/` is not enough on its
    // own. Leaving this off would let any path on the site be requested through
    // the optimizer as a resizing proxy.
    //
    // Still needed alongside the remote pattern above: with no blob token —
    // local development — Payload keeps serving uploads from disk at this path.
    localPatterns: [
      {
        // Uploads, served by Payload.
        pathname: '/api/media/file/**',
      },
      {
        // Static art committed to `public/` — currently the home page hero.
        pathname: '/*.jpg',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
