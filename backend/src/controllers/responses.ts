import type { Response } from 'express';
import type { Page, PageRequest } from '../domain/pagination';

export function sendPage(res: Response, { items, total }: Page, { page, limit }: PageRequest) {
  res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}
