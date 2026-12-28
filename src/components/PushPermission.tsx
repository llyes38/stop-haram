import type { PushStatus } from "@/lib/usePushNotifications";

type Props = { status: PushStatus; error: string | null; onEnable: () => void };

/** État des notifications sur cet appareil, avec ce qu'il faut faire pour les recevoir. */
export default function PushPermission({ status, error, onEnable }: Props) {
  if (status === "loading") return null;

  if (status === "subscribed") {
    return (
      <p className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 px-4 py-3 text-sm text-emerald-200">
        ✓ Cet appareil peut recevoir tes rappels.
      </p>
    );
  }

  const box = "rounded-xl bg-amber-500/15 border border-amber-400/30 px-4 py-4 text-sm";

  if (status === "install") {
    return (
      <div className={box}>
        <p className="text-amber-200 font-medium mb-2">Ajoute d&apos;abord StopHaram à ton écran d&apos;accueil</p>
        <p className="text-white/80 mb-2">Sur iPhone, les notifications ne marchent que depuis l&apos;icône de l&apos;app :</p>
        <ol className="list-decimal list-inside space-y-1 text-white/80">
          <li>Dans Safari, touche le bouton Partager</li>
          <li>Choisis « Sur l&apos;écran d&apos;accueil »</li>
          <li>Ouvre StopHaram depuis la nouvelle icône, puis reviens ici</li>
        </ol>
      </div>
    );
  }
  if (status === "unsupported") {
    return (
      <p className={`${box} text-amber-200`}>
        Ce navigateur ne reçoit pas les notifications. Ouvre StopHaram avec Chrome sur Android, ou depuis l&apos;écran
        d&apos;accueil sur iPhone (iOS 16.4 ou plus récent).
      </p>
    );
  }
  if (status === "denied") {
    return (
      <div className={box}>
        <p className="text-amber-200 font-medium mb-1">Les notifications sont bloquées</p>
        <p className="text-white/80">
          Ouvre les réglages de ton téléphone, cherche StopHaram (ou ton navigateur), autorise les notifications, puis
          rouvre l&apos;app.
        </p>
      </div>
    );
  }
  return (
    <div className={box}>
      <p className="text-amber-200 font-medium mb-1">Autoriser les notifications sur cet appareil</p>
      <p className="text-white/80 text-xs mb-3">Touche le bouton, puis choisis « Autoriser » quand le téléphone te le demande.</p>
      {error && <p role="alert" className="text-amber-200 text-xs mb-3">{error}</p>}
      <button
        type="button"
        onClick={onEnable}
        className="w-full rounded-xl bg-amber-500/40 border border-amber-400/50 py-3 text-amber-100 font-semibold hover:bg-amber-500/50 transition-colors"
      >
        Activer les notifications
      </button>
    </div>
  );
}
