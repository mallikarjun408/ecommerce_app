import { asyncHandler } from '../middleware/error.middleware';
import type { DashboardService } from '../services/dashboard.service';

export function createDashboardController(dashboard: DashboardService) {
  return {
    get: asyncHandler(async (req, res) => {
      res.json({ success: true, data: await dashboard.overview(req.query) });
    }),
  };
}
