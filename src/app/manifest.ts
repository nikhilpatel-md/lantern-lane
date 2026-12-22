import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lantern Lane",
    short_name: "Lantern Lane",
    description: "Warm K-5 math, reading, and logic lessons plus animated learning games for kids.",
    start_url: `${BASE}/`,
    scope: `${BASE}/`,
    display: "standalone",
    background_color: "#FFFBF5",
    theme_color: "#F2B03A",
    icons: [
      { src: `${BASE}/icon.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/apple-icon.png`, sizes: "180x180", type: "image/png" },
    ],
  };
}
