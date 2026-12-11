const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** Center-crop an uploaded image to the requested size and compress it to JPEG. */
export function compressImage(file: File, width: number, height: number): Promise<string> {
  if (!supportedTypes.has(file.type)) {
    return Promise.reject(new Error('Choose a JPG, PNG, or WebP image.'));
  }

  return new Promise((resolve, reject) => {
    const source = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(source);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return reject(new Error('Could not process this image. Please try another file.'));

      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const cropWidth = width / scale;
      const cropHeight = height / scale;
      const sx = (image.naturalWidth - cropWidth) / 2;
      const sy = (image.naturalHeight - cropHeight) / 2;
      context.drawImage(image, sx, sy, cropWidth, cropHeight, 0, 0, width, height);

      let quality = 0.8;
      let result = canvas.toDataURL('image/jpeg', quality);
      while (result.length > 120 * 1024 && quality > 0.5) {
        quality -= 0.1;
        result = canvas.toDataURL('image/jpeg', quality);
      }
      resolve(result);
    };
    image.onerror = () => {
      URL.revokeObjectURL(source);
      reject(new Error('Could not read this image. Please try another file.'));
    };
    image.src = source;
  });
}
