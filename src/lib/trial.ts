/** Comptes ouverts par un lien d'essai : pas d'email, donc une adresse interne qui ne reçoit rien. */
const TRIAL_DOMAIN = "@essai.invalid";

export const trialEmail = (id: string) => `essai-${id}${TRIAL_DOMAIN}`;
export const isTrialEmail = (email?: string | null) => !!email && email.endsWith(TRIAL_DOMAIN);
