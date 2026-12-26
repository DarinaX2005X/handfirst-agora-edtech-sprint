import type { NextConfig } from "next";

const config: NextConfig = {
  // A second folder lets a new build be made while the last one is still being shown.
  distDir: process.env.HANDFIRST_DIST ?? ".next",
  // Types are checked by "npm run check"; a build for showing does not repeat it.
  typescript: { ignoreBuildErrors: !!process.env.HANDFIRST_DIST },
  reactStrictMode: false,
  devIndicators: false,
  poweredByHeader: false,
  // The browser would guess that /call is a language, because /vi is one, and ask for pages that do not exist.
  experimental: { optimisticRouting: false },
  // Figures carry a version in their address, so a second visit takes them from the browser.
  headers: async () => [
    { source: "/figures/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
  // Every page lies under its language (src/app/[lang]). English is shown at the plain address.
  redirects: async () => [{ source: "/en/:path*", destination: "/:path*", permanent: true }],
  rewrites: async () => ({
    beforeFiles: [],
    afterFiles: [{ source: "/:path((?!(?:en|vi)(?:/|$)|api/|_next/).*)", destination: "/en/:path" }],
    fallback: [],
  }),
};

export default config;
