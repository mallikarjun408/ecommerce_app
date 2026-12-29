export const measurementUnits = ['kg', 'g', 'l', 'ml', 'piece'] as const;
export type MeasurementUnit = typeof measurementUnits[number];

export function validQuantity(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1_000_000
    && Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-7;
}

export function validImageUrl(value?: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
