import type { Metadata } from "next";
import Invitation from "./Invitation";

const title = "Un proche te propose un défi à 2";
const description = "30 jours pour lâcher une mauvaise habitude, chacun de son côté. Le quiz est gratuit et tes réponses restent privées.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, siteName: "StopHaram", locale: "fr_FR", type: "website" },
  robots: { index: false },
};

export default function InvitationPage() {
  return <Invitation />;
}
