export const unitLabels = {
  kg: 'kg',
  g: 'g',
  l: 'L',
  ml: 'mL',
  piece: 'piece',
} as const;

export type MeasurementUnit = keyof typeof unitLabels;
export const units = Object.keys(unitLabels) as MeasurementUnit[];

// Without a category every unit is allowed; a category without units allows pieces only.
export function allowedUnitsFor(category?: { allowedUnits?: MeasurementUnit[] }): MeasurementUnit[] {
  if (!category) return units;
  return category.allowedUnits?.length ? category.allowedUnits : ['piece'];
}
