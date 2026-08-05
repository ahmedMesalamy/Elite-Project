import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  images: {
    // An allow-list, so anything not named here is refused outright rather than
    // optimized — which is why adding a file to `public/` is not enough on its
    // own. Leaving this off would let any path on the site be requested through
    // the optimizer as a resizing proxy.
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
