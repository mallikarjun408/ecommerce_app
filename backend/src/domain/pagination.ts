export type PageRequest = { page: number; limit: number };
export type Page<T = unknown> = { items: T[]; total: number };

export function parsePage({ page = 1, limit = 20 }: Record<string, unknown>): PageRequest {
  return { page: Number(page), limit: Number(limit) };
}

export const skipFor = ({ page, limit }: PageRequest) => (page - 1) * limit;

/** For customer-facing lists: invalid or oversized values fall back to safe ones. */
export function parseBoundedPage({ page, limit }: Record<string, unknown>, defaultLimit = 20, maxLimit = 50): PageRequest {
  const whole = (value: unknown, fallback: number, max: number) =>
    Math.min(Math.max(Math.floor(Number(value)) || fallback, 1), max);
  return { page: whole(page, 1, 10_000), limit: whole(limit, defaultLimit, maxLimit) };
}
