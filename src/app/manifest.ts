import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lantern Lane",
    short_name: "Lantern Lane",
    description: "Warm K-5 math, reading, and logic lessons plus animated learning games for kids.",
    start_url: "/lantern-lane/",
    scope: "/lantern-lane/",
    display: "standalone",
    background_color: "#FFFBF5",
    theme_color: "#F2B03A",
    icons: [
      { src: "/lantern-lane/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/lantern-lane/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
