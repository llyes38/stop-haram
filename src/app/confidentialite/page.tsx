import ConsentReset from "@/components/ConsentReset";
import LegalPage from "@/components/LegalPage";
import { EDITOR } from "@/lib/legal";

export const metadata = { title: "Confidentialité — StopHaram" };

export default function ConfidentialitePage() {
  const mail = <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>;
  return (
    <LegalPage title="Politique de confidentialité">
      <p>
        StopHaram traite des informations très personnelles. On les utilise seulement pour faire marcher l&apos;app. On ne
        les vend pas et on ne s&apos;en sert pas pour de la publicité. Responsable : {EDITOR.name}, {mail}.
      </p>
      <h2>Ce qui est enregistré sur ton compte</h2>
      <ul>
        <li>Ton adresse email, pour te connecter.</li>
        <li>
          Tes réponses au quiz, ton profil, ta photo si tu en ajoutes une, ton plan, tes jours, tes rechutes, tes
          invocations et tes dons notés. Ces données peuvent révéler ta religion, ta santé ou ta vie intime : on ne les
          enregistre qu&apos;avec ton accord, donné à la connexion.
        </li>
        <li>L&apos;état de ton abonnement. Ta carte bancaire est gérée par Stripe, on ne la voit jamais.</li>
        <li>L&apos;heure de ton rappel et l&apos;adresse technique de ton téléphone pour les notifications.</li>
        <li>Ton pseudo, ton score et ton Instagram, seulement si tu rejoins le classement. Les autres abonnés les voient.</li>
      </ul>
      <p>Avant la connexion, tes réponses restent sur ton téléphone.</p>
      <h2>Compagnon et péché personnalisé</h2>
      <p>
        Tes messages dans « Se confier », et le texte que tu écris si tu choisis « Autre » dans le quiz, sont envoyés à
        OpenAI pour préparer la réponse. StopHaram ne garde pas tes conversations. Évite d&apos;y mettre ton nom ou celui
        d&apos;autres personnes.
      </p>
      <h2>Qui nous aide à faire marcher l&apos;app</h2>
      <ul>
        <li>Supabase (comptes et données), Vercel (site), Stripe (paiement), OpenAI (compagnon).</li>
        <li>Aladhan, qui reçoit la ville choisie pour calculer les heures de prière.</li>
        <li>Google, Apple ou Mozilla, qui transportent les notifications.</li>
        <li>Microsoft Clarity, seulement si tu acceptes. Les textes de l&apos;app sont masqués. <ConsentReset /></li>
      </ul>
      <p>
        Certains de ces services sont aux États-Unis. Ils s&apos;appuient sur les protections prévues par le droit
        européen (cadre de protection des données UE-États-Unis ou clauses types).
      </p>
      <h2>Combien de temps</h2>
      <p>
        Tant que ton compte existe. Quand tu le supprimes, tes données sont effacées. Stripe garde les factures le temps
        exigé par la loi.
      </p>
      <h2>Tes droits</h2>
      <p>
        Dans Compte, « Supprimer mon compte et mes données » efface tout et retire ton accord. Pour voir, corriger ou
        récupérer tes données, écris à {mail}. Tu peux aussi faire une réclamation à la CNIL (cnil.fr).
      </p>
    </LegalPage>
  );
}
