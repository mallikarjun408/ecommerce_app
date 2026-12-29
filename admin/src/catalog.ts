export const unitLabels = {
  kg: 'kg',
  g: 'g',
  l: 'L',
  ml: 'mL',
  piece: 'piece',
} as const;

export type MeasurementUnit = keyof typeof unitLabels;
export const units = Object.keys(unitLabels) as MeasurementUnit[];
