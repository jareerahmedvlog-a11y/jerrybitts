import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jerry Bites Express",
    short_name: "Jerry Bites",
    description: "Giant Shapater rolls, burgers, pizza and tikka in Karachi. Order online.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0c0f",
    theme_color: "#d7262e",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
