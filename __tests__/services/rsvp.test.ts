import { getRsvpsForEvent, submitRsvp, updateRsvpStatus, approveLateness } from '../../src/services/rsvp';

const mockSelect = jest.fn();
const mockUpsert = jest.fn();
const mockUpdate = jest.fn();
const mockChannel = jest.fn();

jest.mock('../../src/services/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockImplementation(() => mockSelect()),
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockImplementation(() => mockUpsert()),
        }),
      }),
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockImplementation(() => mockUpdate()),
          }),
        }),
      }),
    })),
    channel: jest.fn(() => ({
      on: jest.fn().mockReturnThis(),
      subscribe: jest.fn(),
    })),
  },
}));

const mockRsvp = {
  id: 'r1',
  event_id: 'e1',
  user_id: 'u1',
  status: 'attending' as const,
  proposed_time: null,
  admin_approved: false,
  created_at: '',
  updated_at: '',
};

describe('RSVP Service', () => {
  beforeEach(() => jest.clearAllMocks());

  it('getRsvpsForEvent returns rsvps', async () => {
    mockSelect.mockResolvedValue({ data: [mockRsvp], error: null });
    const result = await getRsvpsForEvent('e1');
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('attending');
  });

  it('submitRsvp upserts and returns rsvp', async () => {
    mockUpsert.mockResolvedValue({ data: mockRsvp, error: null });
    const result = await submitRsvp({ event_id: 'e1', user_id: 'u1', status: 'attending' });
    expect(result.id).toBe('r1');
  });

  it('updateRsvpStatus updates status', async () => {
    const updated = { ...mockRsvp, status: 'late' as const, proposed_time: '2026-04-06T09:30:00Z' };
    mockUpdate.mockResolvedValue({ data: updated, error: null });
    const result = await updateRsvpStatus('r1', 'late', '2026-04-06T09:30:00Z');
    expect(result.status).toBe('late');
  });

  it('approveLateness sets admin_approved', async () => {
    const approved = { ...mockRsvp, status: 'late' as const, admin_approved: true };
    mockUpdate.mockResolvedValue({ data: approved, error: null });
    const result = await approveLateness('r1');
    expect(result.admin_approved).toBe(true);
  });

  it('getRsvpsForEvent throws on error', async () => {
    mockSelect.mockResolvedValue({ data: null, error: new Error('DB error') });
    await expect(getRsvpsForEvent('e1')).rejects.toThrow('DB error');
  });
});
