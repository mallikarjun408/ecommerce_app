const SIZE = 192;

export const canPickPhoto = true;

// Crops to a square and shrinks the picture so that it is small enough to store with the profile.
async function shrink(file: File) {
  const image = await createImageBitmap(file).catch(() => { throw new Error('That file is not a readable picture.'); });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the picture.');
  const side = Math.min(image.width, image.height);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/jpeg', 0.8);
}

/** Resolves with a data URL, or null when the customer cancels. */
export function pickPhoto(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) shrink(file).then(resolve, reject);
      else resolve(null);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}
