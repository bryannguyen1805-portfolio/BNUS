export function calculateDaysTogether(startIsoDate: string, referenceIsoDate?: string): number {
  const start = new Date(`${startIsoDate}T00:00:00Z`);
  const ref = referenceIsoDate ? new Date(`${referenceIsoDate}T00:00:00Z`) : new Date();
  const refUtc = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const diffDays = Math.floor((refUtc - startUtc) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}
