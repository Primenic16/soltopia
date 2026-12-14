import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Soltopia",
    short_name: "Soltopia",
    description: "A playful trading school: short lessons with Sollie the dodo, then practice on live market data.",
    start_url: "/play",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F7F2FF",
    theme_color: "#F7F2FF",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
