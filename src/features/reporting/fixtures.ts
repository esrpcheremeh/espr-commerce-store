/**
 * PREVIEW FIXTURES — sample sales figures for the admin workspace on preview deployments only.
 * Deterministic, clearly labelled "Sample data" wherever shown; not ESPR transactions.
 */
export type DailySales = { date: string; orders: number; grossPesewas: string; refundsPesewas: string; netPesewas: string };

export function fixtureDailySales(days: number, end = "2026-12-06"): DailySales[] {
  const endMs = Date.parse(`${end}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(endMs - (days - 1 - i) * 86400000);
    const weekday = d.getUTCDay();
    const orders = 3 + ((i * 7 + 3) % 6) + (weekday === 5 || weekday === 6 ? 3 : 0);
    const gross = orders * (14500 + ((i * 3517) % 9000));
    const refunds = i % 9 === 4 ? 12000 : 0;
    return { date: d.toISOString().slice(0, 10), orders, grossPesewas: String(gross), refundsPesewas: String(refunds), netPesewas: String(gross - refunds) };
  });
}
