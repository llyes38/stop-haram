/** Prix affichés. Ils doivent rester identiques aux prix créés dans Stripe. */
export const MONTHLY_PRICE = 9.99;
export const ANNUAL_PRICE = 59.94;

export function formatPrice(value: number): string {
  return value.toFixed(2).replace(".", ",") + " €";
}
