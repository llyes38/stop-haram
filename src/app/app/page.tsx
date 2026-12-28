import { redirect } from "next/navigation";

/** Ancienne adresse de l'app, gardée pour les liens déjà partagés. */
export default function AppPage() {
  redirect("/home");
}
