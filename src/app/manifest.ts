import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OutreachAI",
    short_name: "OutreachAI",
    description:
      "Autonomous AI agent for Indian consumer disputes, logistics NDR overrides, and verified payment resolutions.",
    start_url: "/",
    display: "standalone",
    background_color: "#08090d",
    theme_color: "#8b5cf6",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
