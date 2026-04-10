/**
 * Phase 15-04: Mandatory selfie clock-in tests.
 *
 * Verifies that enhancedClockIn rejects empty/whitespace selfieUrl at
 * runtime and that there is no bypass code path inserting directly into
 * clock_ins. Also asserts the prominent CTA markers exist in event/[id].
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';

// Mock the supabase client BEFORE importing clockIn. Jest requires mock
// factory variables to be prefixed with `mock` to satisfy the out-of-scope
// variable guard — see https://jestjs.io/docs/es6-class-mocks#calling-jestmock-with-the-module-factory-parameter
const mockInsertFn = jest.fn();
const mockSelectFn = jest.fn();
const mockSingleFn = jest.fn();
const mockFromFn = jest.fn();

jest.mock('../services/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFromFn(...args),
  },
}));

jest.mock('../services/events', () => ({
  getEventById: jest.fn().mockResolvedValue({
    id: 'evt-1',
    title: 'Sunday Service',
    clock_in_time: null,
    starts_at: new Date().toISOString(),
  }),
}));

jest.mock('../services/rsvp', () => ({
  getRsvpsForEvent: jest.fn().mockResolvedValue([]),
}));

jest.mock('../services/notifications', () => ({
  notifyClockIn: jest.fn().mockResolvedValue(undefined),
}));

import { enhancedClockIn } from '../services/clockIn';

describe('Phase 15-04: enhancedClockIn selfie guard', () => {
  beforeEach(() => {
    mockInsertFn.mockReset();
    mockSelectFn.mockReset();
    mockSingleFn.mockReset();
    mockFromFn.mockReset();

    // Default happy-path chain: supabase.from('clock_ins').insert().select().single()
    mockSingleFn.mockResolvedValue({
      data: {
        id: 'ci-1',
        event_id: 'evt-1',
        user_id: 'u-1',
        selfie_url: 'https://storage/selfie.jpg',
        late_status: 'on_time',
        user: null,
      },
      error: null,
    });
    mockSelectFn.mockReturnValue({ single: mockSingleFn });
    mockInsertFn.mockReturnValue({ select: mockSelectFn });
    mockFromFn.mockReturnValue({ insert: mockInsertFn });
  });

  it('throws when selfieUrl is an empty string', async () => {
    await expect(
      enhancedClockIn('evt-1', 'u-1', '', 'Alice'),
    ).rejects.toThrow(/Selfie is required/);
    expect(mockInsertFn).not.toHaveBeenCalled();
  });

  it('throws when selfieUrl is whitespace only', async () => {
    await expect(
      enhancedClockIn('evt-1', 'u-1', '   \t\n ', 'Alice'),
    ).rejects.toThrow(/Selfie is required/);
    expect(mockInsertFn).not.toHaveBeenCalled();
  });

  it('throws when selfieUrl is undefined at runtime', async () => {
    // Bypass TS — simulate a caller that skipped the type
    await expect(
      enhancedClockIn('evt-1', 'u-1', undefined as unknown as string, 'Alice'),
    ).rejects.toThrow(/Selfie is required/);
    expect(mockInsertFn).not.toHaveBeenCalled();
  });

  it('passes through to insert when selfieUrl is a valid URL', async () => {
    await expect(
      enhancedClockIn('evt-1', 'u-1', 'https://storage/selfie.jpg', 'Alice'),
    ).resolves.toBeTruthy();
    expect(mockFromFn).toHaveBeenCalledWith('clock_ins');
    expect(mockInsertFn).toHaveBeenCalledTimes(1);
    const insertArg = mockInsertFn.mock.calls[0][0];
    expect(insertArg.selfie_url).toBe('https://storage/selfie.jpg');
  });
});

describe('Phase 15-04: No bypass code path for clock_ins inserts', () => {
  it('src/services/events.ts does not expose a direct clockIn insert', () => {
    const src = readFileSync(
      resolve(__dirname, '../services/events.ts'),
      'utf8',
    );
    // The old bypass function was `export async function clockIn(...)`
    expect(src).not.toMatch(/export\s+async\s+function\s+clockIn\s*\(/);
  });
});

describe('Phase 15-04: Prominent Clock-In CTA on event detail', () => {
  const src = readFileSync(
    resolve(__dirname, '../../app/event/[id].tsx'),
    'utf8',
  );

  it('renders a "Clock In with Selfie" CTA card', () => {
    expect(src).toMatch(/Clock In with Selfie/);
    expect(src).toMatch(/Take Selfie to Clock In/);
  });

  it('gates the CTA on canClockIn (not clocked in, event not completed/cancelled)', () => {
    expect(src).toMatch(/canClockIn/);
    expect(src).toMatch(/!isClocked/);
  });
});
