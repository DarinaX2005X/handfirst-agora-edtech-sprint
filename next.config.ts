import type { NextConfig } from "next";

/** While developing, the tools of Next evaluate code and keep a line open to the browser. A build for visitors allows neither. */
const developing = process.env.NODE_ENV === "development";

/**
 * Sent with every page. No other site may show Handfirst in a frame, where it could take over the permission
 * for the camera, and the page may load and send only to its own address.
 */
const SAFE = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${developing ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self' blob:",
      "font-src 'self' data:",
      `connect-src 'self' blob: data:${developing ? " ws:" : ""}`,
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), accelerometer=(self), gyroscope=(self), geolocation=(), display-capture=(), payment=(), usb=()",
  },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];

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
    { source: "/:path*", headers: SAFE },
    { source: "/figures/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    // A recording is named after its words. The lists beside them have no such name and are asked for every time.
    { source: "/voice/:lang/:file", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
  ],
  // Every page lies under its language (src/app/[lang]). English is shown at the plain address.
  redirects: async () => [
    { source: "/en/:path*", destination: "/:path*", permanent: true },
    // The cushions lie on the page of the lessons now.
    { source: "/progress", destination: "/lessons", permanent: true },
    { source: "/vi/progress", destination: "/vi/lessons", permanent: true },
  ],
  rewrites: async () => ({
    beforeFiles: [],
    afterFiles: [{ source: "/:path((?!(?:en|vi)(?:/|$)|api/|_next/).*)", destination: "/en/:path" }],
    fallback: [],
  }),
};

export default config;
