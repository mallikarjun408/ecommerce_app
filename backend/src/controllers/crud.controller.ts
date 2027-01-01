import { ApiError } from '../domain/api-error';
import { parsePage } from '../domain/pagination';
import { asyncHandler } from '../middleware/error.middleware';
import type { CrudService } from '../services/ports';
import { sendPage } from './responses';

/** HTTP handlers for any resource that fulfils the CRUD contract. */
export function createCrudController(service: CrudService, name: string) {
  const found = <T>(item: T) => {
    if (!item) throw new ApiError(404, `${name} not found`);
    return item;
  };

  return {
    list: asyncHandler(async (req, res) => {
      const page = parsePage(req.query);
      sendPage(res, await service.list(req.query, page), page);
    }),
    get: asyncHandler(async (req, res) => {
      res.json({ success: true, data: found(await service.get(req.params.id)) });
    }),
    create: asyncHandler(async (req, res) => {
      res.status(201).json({ success: true, data: await service.create(req.body) });
    }),
    update: asyncHandler(async (req, res) => {
      res.json({ success: true, data: found(await service.update(req.params.id, req.body)) });
    }),
    remove: asyncHandler(async (req, res) => {
      found(await service.remove(req.params.id));
      res.json({ success: true, message: `${name} deleted successfully` });
    }),
  };
}

export type CrudController = ReturnType<typeof createCrudController>;
