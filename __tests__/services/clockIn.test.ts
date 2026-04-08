import { determineLateStatus } from '../../src/services/clockIn';
import type { EventRsvp } from '../../src/types/database';

jest.mock('../../src/services/supabase', () => ({
  supabase: {},
}));
jest.mock('../../src/services/events', () => ({
  getEventById: jest.fn(),
}));
jest.mock('../../src/services/rsvp', () => ({
  getRsvpsForEvent: jest.fn(),
}));
jest.mock('../../src/services/notifications', () => ({
  notifyClockIn: jest.fn(),
}));

function makeRsvp(overrides: Partial<EventRsvp> & { user_id: string }): EventRsvp {
  return {
    id: 'rsvp-1',
    event_id: 'evt-1',
    status: 'late',
    proposed_time: null,
    admin_approved: false,
    created_at: '',
    updated_at: '',
    ...overrides,
  };
}

describe('determineLateStatus', () => {
  const clockInTime = '2026-04-08T08:00:00.000Z';
  const userId = 'user-1';

  it('returns on_time when clockedInAt <= clockInTime', () => {
    const result = determineLateStatus('2026-04-08T07:55:00.000Z', clockInTime, [], userId);
    expect(result).toBe('on_time');
  });

  it('returns on_time when clockedInAt equals clockInTime exactly', () => {
    const result = determineLateStatus(clockInTime, clockInTime, [], userId);
    expect(result).toBe('on_time');
  });

  it('returns on_time when clockInTime is null (no expected time)', () => {
    const result = determineLateStatus('2026-04-08T09:00:00.000Z', null, [], userId);
    expect(result).toBe('on_time');
  });

  it('returns approved_late when late and user has admin-approved RSVP', () => {
    const rsvps = [
      makeRsvp({ user_id: userId, status: 'late', admin_approved: true }),
    ];
    const result = determineLateStatus('2026-04-08T08:30:00.000Z', clockInTime, rsvps, userId);
    expect(result).toBe('approved_late');
  });

  it('returns unapproved_late when late and no approved RSVP exists', () => {
    const result = determineLateStatus('2026-04-08T08:30:00.000Z', clockInTime, [], userId);
    expect(result).toBe('unapproved_late');
  });

  it('returns unapproved_late when late and RSVP exists but not yet approved', () => {
    const rsvps = [
      makeRsvp({ user_id: userId, status: 'late', admin_approved: false }),
    ];
    const result = determineLateStatus('2026-04-08T08:30:00.000Z', clockInTime, rsvps, userId);
    expect(result).toBe('unapproved_late');
  });

  it('returns unapproved_late when late and RSVP is for different user', () => {
    const rsvps = [
      makeRsvp({ user_id: 'other-user', status: 'late', admin_approved: true }),
    ];
    const result = determineLateStatus('2026-04-08T08:30:00.000Z', clockInTime, rsvps, userId);
    expect(result).toBe('unapproved_late');
  });
});
