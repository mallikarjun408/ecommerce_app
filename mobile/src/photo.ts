export const canPickPhoto = false;

export const pickPhoto = (): Promise<string | null> =>
  Promise.reject(new Error('Adding a picture is currently available only in the web preview.'));
