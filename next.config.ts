import type { NextConfig } from "next";

const config: NextConfig = {
  // A second folder lets a new build be made while the last one is still being shown.
  distDir: process.env.HANDFIRST_DIST ?? ".next",
  reactStrictMode: false,
  devIndicators: false,
  poweredByHeader: false,
};

export default config;
