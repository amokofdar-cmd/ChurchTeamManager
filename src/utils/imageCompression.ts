import * as ImageManipulator from 'expo-image-manipulator';

const MAX_DIMENSION = 1200;
const JPEG_QUALITY = 0.7;

export interface CompressedImage {
  uri: string;
  base64: string;
}

/**
 * Compresses an image to max 1200px on the longest edge at JPEG quality 0.7.
 * Returns both the URI and base64 representation of the compressed image.
 */
export async function compressImage(uri: string): Promise<CompressedImage> {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: MAX_DIMENSION } }],
    {
      compress: JPEG_QUALITY,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    }
  );

  if (!result.base64) {
    throw new Error('Image compression failed: no base64 data returned');
  }

  return {
    uri: result.uri,
    base64: result.base64,
  };
}
