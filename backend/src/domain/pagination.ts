export type PageRequest = { page: number; limit: number };
export type Page<T = unknown> = { items: T[]; total: number };

export function parsePage({ page = 1, limit = 20 }: Record<string, unknown>): PageRequest {
  return { page: Number(page), limit: Number(limit) };
}

export const skipFor = ({ page, limit }: PageRequest) => (page - 1) * limit;
