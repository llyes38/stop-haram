import type { MetadataRoute } from "next";

/** Rend l'app installable. Sans ce fichier, un iPhone ne peut recevoir aucune notification. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "StopHaram",
    short_name: "StopHaram",
    description: "Un accompagnement discret et bienveillant",
    lang: "fr",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#0a1f12",
    theme_color: "#0a1f12",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
