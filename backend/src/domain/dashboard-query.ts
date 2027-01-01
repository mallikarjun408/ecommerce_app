import { ApiError } from './api-error';

export type DateRange = { from?: Date; before?: Date };

function parseDate(value: unknown, name: string): Date | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${name} must be a date in YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `${name} is not a valid date.`);
  }
  return date;
}

export function parseDashboardQuery(query: Record<string, unknown>, pageSize: number) {
  const start = parseDate(query.startDate, 'Start date');
  const end = parseDate(query.endDate, 'End date');
  if (start && end && start > end) throw new ApiError(400, 'Start date must not be after end date.');
  const rawPage = query.stockPage ?? '1';
  if (typeof rawPage !== 'string' || !/^[1-9]\d*$/.test(rawPage) || !Number.isSafeInteger(Number(rawPage))
    || !Number.isSafeInteger((Number(rawPage) - 1) * pageSize)) {
    throw new ApiError(400, 'Stock page must be a positive whole number.');
  }
  const range: DateRange = {
    from: start,
    // The end date is inclusive, so the range stops before the following day.
    before: end && new Date(end.getTime() + 24 * 60 * 60 * 1000),
  };
  return { range, stockPage: Number(rawPage) };
}
