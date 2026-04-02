import { renderHook, act } from '@testing-library/react-native';
import { usePhotoCapture } from '../../src/hooks/usePhotoCapture';

// Mock expo-image-picker
const mockLaunchCameraAsync = jest.fn();
const mockLaunchImageLibraryAsync = jest.fn();
const mockRequestMediaLibraryPermissionsAsync = jest.fn();

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: (...args: unknown[]) => mockLaunchCameraAsync(...args),
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchImageLibraryAsync(...args),
  requestMediaLibraryPermissionsAsync: () => mockRequestMediaLibraryPermissionsAsync(),
  CameraType: { front: 'front', back: 'back' },
}));

// Mock expo-camera
const mockRequestPermission = jest.fn();
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [{ granted: true }, mockRequestPermission],
}));

// Mock image compression — pass through uri, return same base64
jest.mock('../../src/utils/imageCompression', () => ({
  compressImage: jest.fn((uri: string) =>
    Promise.resolve({ uri, base64: 'compressed_' + uri.split('//')[1] })
  ),
}));

// Mock Alert
jest.spyOn(require('react-native').Alert, 'alert').mockImplementation(() => {});

describe('usePhotoCapture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRequestPermission.mockResolvedValue({ granted: true });
  });

  it('initializes with null photo and no capturing state', () => {
    const { result } = renderHook(() => usePhotoCapture());
    expect(result.current.photo).toBeNull();
    expect(result.current.isCapturing).toBe(false);
    expect(result.current.hasPermission).toBe(true);
  });

  it('takeSelfie returns photo result on success', async () => {
    mockLaunchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://selfie.jpg', base64: 'abc123' }],
    });

    const { result } = renderHook(() => usePhotoCapture());

    let photoResult: unknown;
    await act(async () => {
      photoResult = await result.current.takeSelfie();
    });

    expect(photoResult).toEqual({ uri: 'file://selfie.jpg', base64: 'compressed_selfie.jpg' });
    expect(result.current.photo).toEqual({ uri: 'file://selfie.jpg', base64: 'compressed_selfie.jpg' });
  });

  it('takeSelfie returns null when user cancels', async () => {
    mockLaunchCameraAsync.mockResolvedValue({ canceled: true, assets: [] });

    const { result } = renderHook(() => usePhotoCapture());

    let photoResult: unknown;
    await act(async () => {
      photoResult = await result.current.takeSelfie();
    });

    expect(photoResult).toBeNull();
    expect(result.current.photo).toBeNull();
  });

  it('pickFromGallery returns photo result on success', async () => {
    mockRequestMediaLibraryPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockLaunchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://gallery.jpg', base64: 'gallery123' }],
    });

    const { result } = renderHook(() => usePhotoCapture());

    let photoResult: unknown;
    await act(async () => {
      photoResult = await result.current.pickFromGallery();
    });

    expect(photoResult).toEqual({ uri: 'file://gallery.jpg', base64: 'compressed_gallery.jpg' });
  });

  it('pickFromGallery returns null when permission denied', async () => {
    mockRequestMediaLibraryPermissionsAsync.mockResolvedValue({ status: 'denied' });

    const { result } = renderHook(() => usePhotoCapture());

    let photoResult: unknown;
    await act(async () => {
      photoResult = await result.current.pickFromGallery();
    });

    expect(photoResult).toBeNull();
  });

  it('clearPhoto resets photo state', async () => {
    mockLaunchCameraAsync.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://selfie.jpg', base64: 'abc123' }],
    });

    const { result } = renderHook(() => usePhotoCapture());

    await act(async () => {
      await result.current.takeSelfie();
    });

    expect(result.current.photo).not.toBeNull();

    act(() => {
      result.current.clearPhoto();
    });

    expect(result.current.photo).toBeNull();
  });
});
