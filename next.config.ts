import type { NextConfig } from "next";

// GitHub Pages serves the site under /lantern-lane. LANTERN_ROOT=1 builds it for the Netlify site root.
const basePath = process.env.LANTERN_ROOT === "1" ? "" : "/lantern-lane";

const nextConfig: NextConfig = {
  output: "export",
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  trailingSlash: true,
  images: { unoptimized: true },
  outputFileTracingRoot: import.meta.dirname,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
