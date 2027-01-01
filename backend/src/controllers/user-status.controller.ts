import { ApiError } from '../domain/api-error';
import { asyncHandler } from '../middleware/error.middleware';
import type { UserStatusStore } from '../services/ports';

export function createUserStatusController(users: UserStatusStore) {
  return {
    toggle: asyncHandler(async (req, res) => {
      const user = await users.setStatus(req.params.id, req.body.status);
      if (!user) throw new ApiError(404, 'User not found');
      res.json({ success: true, data: user });
    }),
  };
}
