import { uploadClockInSelfie } from '../../src/services/storage';

// Mock supabase
const mockUpload = jest.fn();
const mockGetPublicUrl = jest.fn();

jest.mock('../../src/services/supabase', () => ({
  supabase: {
    storage: {
      from: jest.fn(() => ({
        upload: mockUpload,
        getPublicUrl: mockGetPublicUrl,
      })),
    },
  },
}));

describe('uploadClockInSelfie', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uploads selfie to correct path and returns public URL', async () => {
    mockUpload.mockResolvedValue({ error: null });
    mockGetPublicUrl.mockReturnValue({
      data: { publicUrl: 'https://storage.supabase.co/clock-ins/events/evt-1/user-1.jpg' },
    });

    const url = await uploadClockInSelfie('evt-1', 'user-1', 'dGVzdA==');

    expect(mockUpload).toHaveBeenCalledWith(
      'events/evt-1/user-1.jpg',
      expect.any(Uint8Array),
      { contentType: 'image/jpeg', upsert: true }
    );
    expect(url).toBe('https://storage.supabase.co/clock-ins/events/evt-1/user-1.jpg');
  });

  it('throws on upload error', async () => {
    mockUpload.mockResolvedValue({ error: new Error('Upload failed') });

    await expect(uploadClockInSelfie('evt-1', 'user-1', 'dGVzdA==')).rejects.toThrow(
      'Upload failed'
    );
  });
});
