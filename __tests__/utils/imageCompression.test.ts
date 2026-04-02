import { compressImage } from '../../src/utils/imageCompression';

const mockManipulateAsync = jest.fn();

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: (...args: unknown[]) => mockManipulateAsync(...args),
  SaveFormat: { JPEG: 'jpeg' },
}));

describe('compressImage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('compresses image with correct parameters', async () => {
    mockManipulateAsync.mockResolvedValue({
      uri: 'file://compressed.jpg',
      base64: 'compressedBase64Data',
      width: 1200,
      height: 900,
    });

    const result = await compressImage('file://original.jpg');

    expect(mockManipulateAsync).toHaveBeenCalledWith(
      'file://original.jpg',
      [{ resize: { width: 1200 } }],
      {
        compress: 0.7,
        format: 'jpeg',
        base64: true,
      }
    );
    expect(result).toEqual({
      uri: 'file://compressed.jpg',
      base64: 'compressedBase64Data',
    });
  });

  it('throws when no base64 is returned', async () => {
    mockManipulateAsync.mockResolvedValue({
      uri: 'file://compressed.jpg',
      base64: undefined,
      width: 1200,
      height: 900,
    });

    await expect(compressImage('file://original.jpg')).rejects.toThrow(
      'Image compression failed: no base64 data returned'
    );
  });

  it('passes through manipulator errors', async () => {
    mockManipulateAsync.mockRejectedValue(new Error('Manipulator failed'));

    await expect(compressImage('file://bad.jpg')).rejects.toThrow('Manipulator failed');
  });
});
