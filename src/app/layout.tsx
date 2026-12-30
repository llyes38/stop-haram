import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Ambiance from "@/components/Ambiance";
import AppGuard from "@/components/AppGuard";
import Clarity from "@/components/Clarity";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "StopHaram",
  description: "Marre de retomber dans les mêmes péchés ? 30 jours pour reprendre le contrôle, avec une aide immédiate quand tu vas craquer.",
  icons: { icon: "/icon-192.png", apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "StopHaram", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1c2a49",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      {/* data-clarity-mask : aucun texte de l'app n'est envoyé à la mesure d'audience. */}
      <body className="antialiased" data-clarity-mask="true">
        <Providers>
          <AppGuard>{children}</AppGuard>
        </Providers>
        <Ambiance />
        <Clarity />
      </body>
    </html>
  );
}
