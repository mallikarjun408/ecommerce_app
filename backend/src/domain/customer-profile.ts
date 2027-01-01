import { ApiError } from './api-error';

export type CustomerProfile = { name: string; photo: string };

// Pictures are stored with the profile, so only small, client-resized images are accepted.
const MAX_PHOTO_LENGTH = 70_000;
const photoPattern = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function parseCustomerProfile(body: unknown): CustomerProfile {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 80) throw new ApiError(400, 'A name of up to 80 characters is required.');
  const photo = input.photo ?? '';
  if (typeof photo !== 'string' || photo.length > MAX_PHOTO_LENGTH || (photo && !photoPattern.test(photo))) {
    throw new ApiError(400, 'The picture must be a small JPEG, PNG or WebP image.');
  }
  return { name, photo };
}
