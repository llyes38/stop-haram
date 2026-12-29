import LegalPage from "@/components/LegalPage";
import { EDITOR } from "@/lib/legal";
import { ANNUAL_PRICE, MONTHLY_PRICE, formatPrice } from "@/lib/pricing";

export const metadata = { title: "Conditions d'utilisation — StopHaram" };

export default function CguPage() {
  return (
    <LegalPage title="Conditions d'utilisation et de vente">
      <h2>1. Le service</h2>
      <p>
        StopHaram, édité par {EDITOR.name}, aide à changer ses habitudes avec un plan de 30 jours, des rappels, un suivi
        et des contenus islamiques. L&apos;app ne remplace ni un savant, ni un médecin, ni un psychologue, et ne donne pas
        de fatwa.
      </p>
      <p>
        En cas de détresse ou d&apos;idées suicidaires, appelle le 3114 (France, gratuit, 24h/24). En cas de danger
        immédiat, appelle le 15 ou le 112.
      </p>
      <h2>2. Compte</h2>
      <p>
        Il faut avoir 15 ans ou plus pour créer un compte, et être majeur(e) ou avoir l&apos;accord d&apos;un parent pour
        payer. Le compte est personnel et ouvert avec une adresse email.
      </p>
      <h2>3. Prix et abonnement</h2>
      <ul>
        <li>Mensuel : {formatPrice(MONTHLY_PRICE)} par mois.</li>
        <li>Annuel : {formatPrice(ANNUAL_PRICE)} par an.</li>
      </ul>
      <p>
        Le paiement passe par Stripe. L&apos;abonnement se renouvelle automatiquement au même prix jusqu&apos;à sa
        résiliation. Pour l&apos;offre annuelle, un email rappelle la date limite pour refuser le renouvellement.
      </p>
      <h2>4. Résiliation</h2>
      <p>
        Tu peux résilier à tout moment dans Compte, « Gérer ou résilier ». L&apos;accès continue jusqu&apos;à la fin de la
        période déjà payée.
      </p>
      <h2>5. Rétractation</h2>
      <p>
        Tu as 14 jours après l&apos;achat pour changer d&apos;avis et être remboursé(e), sans te justifier. Écris à{" "}
        <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a> avec l&apos;adresse email de ton compte.
      </p>
      <h2>6. Offrir à un proche</h2>
      <p>
        Un cadeau est un paiement unique, sans renouvellement. Il crée un lien utilisable une seule fois. La durée commence
        quand ton proche l&apos;active.
      </p>
      <h2>7. Compagnon « Se confier »</h2>
      <p>
        Les réponses sont écrites par une intelligence artificielle. Elles peuvent contenir des erreurs : vérifie auprès
        d&apos;une personne de science pour toute question religieuse importante.
      </p>
      <h2>8. Communauté</h2>
      <p>
        Le classement est facultatif. Les pseudos insultants ou trompeurs peuvent être retirés.
      </p>
      <h2>9. Litiges</h2>
      <p>
        Écris-nous d&apos;abord à {EDITOR.email}. {EDITOR.mediator && `Sans solution, tu peux saisir gratuitement le médiateur : ${EDITOR.mediator}. `}Le droit français s&apos;applique.
      </p>
    </LegalPage>
  );
}
