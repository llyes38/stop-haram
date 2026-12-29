import LegalPage from "@/components/LegalPage";
import { EDITOR } from "@/lib/legal";

export const metadata = { title: "Mentions légales — StopHaram" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur</h2>
      <p>{[EDITOR.name, EDITOR.address, EDITOR.siret && `SIRET ${EDITOR.siret}`].filter(Boolean).join(", ")}.</p>
      {EDITOR.director && <p>Responsable de la publication : {EDITOR.director}.</p>}
      <p>Contact : <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a></p>
      <h2>Hébergement</h2>
      <p>Site : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis (vercel.com).</p>
      <p>Base de données : Supabase (supabase.com).</p>
    </LegalPage>
  );
}
