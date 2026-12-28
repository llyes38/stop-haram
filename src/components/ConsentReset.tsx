"use client";

/** Permet de revenir sur son choix de mesure d'audience. */
export default function ConsentReset() {
  return (
    <button
      type="button"
      className="underline"
      onClick={() => {
        window.localStorage.removeItem("sh_consent");
        window.location.reload();
      }}
    >
      Changer mon choix
    </button>
  );
}
