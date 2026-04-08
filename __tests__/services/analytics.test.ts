import { computeAttendanceStats, computeTaskStats, computeEquipmentStats, computeCapacityInsight } from '../../src/services/analytics';
import type { Event, ClockIn, Task, Profile, Equipment } from '../../src/types/database';

const profiles: Profile[] = [
  { id: 'u1', full_name: 'Alice', role: 'admin', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
  { id: 'u2', full_name: 'Bob', role: 'member', is_active: true, avatar_url: null, phone: null, push_token: null, created_at: '', updated_at: '' },
];

const events: Event[] = [
  { id: 'e1', title: 'Service 1', description: null, event_type: 'service', template_id: null, starts_at: '2026-03-01T09:00:00Z', ends_at: null, clock_in_time: null, status: 'completed', created_by: 'u1', created_at: '', updated_at: '' },
  { id: 'e2', title: 'Service 2', description: null, event_type: 'service', template_id: null, starts_at: '2026-03-08T09:00:00Z', ends_at: null, clock_in_time: null, status: 'completed', created_by: 'u1', created_at: '', updated_at: '' },
  { id: 'e3', title: 'Service 3', description: null, event_type: 'service', template_id: null, starts_at: '2026-03-15T09:00:00Z', ends_at: null, clock_in_time: null, status: 'completed', created_by: 'u1', created_at: '', updated_at: '' },
  { id: 'e4', title: 'Service 4', description: null, event_type: 'service', template_id: null, starts_at: '2026-03-22T09:00:00Z', ends_at: null, clock_in_time: null, status: 'upcoming', created_by: 'u1', created_at: '', updated_at: '' },
];

const clockIns: ClockIn[] = [
  { id: 'c1', event_id: 'e1', user_id: 'u1', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '2026-03-01T08:50:00Z' },
  { id: 'c2', event_id: 'e1', user_id: 'u2', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '2026-03-01T09:05:00Z' }, // late
  { id: 'c3', event_id: 'e2', user_id: 'u1', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '2026-03-08T08:55:00Z' },
  { id: 'c4', event_id: 'e3', user_id: 'u1', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '2026-03-15T08:45:00Z' },
  { id: 'c5', event_id: 'e3', user_id: 'u2', selfie_url: 'url', late_status: 'on_time', clocked_in_at: '2026-03-15T08:50:00Z' },
];

describe('computeAttendanceStats', () => {
  it('calculates attendance rate correctly', () => {
    const stats = computeAttendanceStats(events, clockIns, profiles);
    const alice = stats.find((s) => s.memberId === 'u1');
    const bob = stats.find((s) => s.memberId === 'u2');

    expect(alice?.attended).toBe(3); // e1, e2, e3
    expect(alice?.rate).toBe(1); // 3/3
    expect(bob?.attended).toBe(2); // e1, e3
    expect(bob?.rate).toBeCloseTo(0.667, 2);
  });

  it('counts late arrivals', () => {
    const stats = computeAttendanceStats(events, clockIns, profiles);
    const bob = stats.find((s) => s.memberId === 'u2');
    expect(bob?.lateCount).toBe(1); // clocked in after 09:00 for e1
  });

  it('returns empty array when no completed events', () => {
    const upcomingOnly = events.filter((e) => e.status === 'upcoming');
    const stats = computeAttendanceStats(upcomingOnly, clockIns, profiles);
    expect(stats).toHaveLength(0);
  });
});

describe('computeTaskStats', () => {
  const tasks: Task[] = [
    { id: 't1', event_id: 'e1', title: 'Sound check', description: null, assigned_to: 'u1', completed_by: 'u1', completed_on_behalf: false, status: 'completed', proof_photo_url: null, depends_on: [], sort_order: 0, required_skill: 'Sound Board', estimated_minutes: 15, actual_minutes: 12, execution_mode: 'parallel', started_at: null, completed_at: '2026-03-01T09:12:00Z', created_at: '' },
    { id: 't2', event_id: 'e1', title: 'Sound check 2', description: null, assigned_to: 'u1', completed_by: 'u1', completed_on_behalf: false, status: 'completed', proof_photo_url: null, depends_on: [], sort_order: 1, required_skill: 'Sound Board', estimated_minutes: 15, actual_minutes: 18, execution_mode: 'parallel', started_at: null, completed_at: '2026-03-01T09:18:00Z', created_at: '' },
    { id: 't3', event_id: 'e1', title: 'Set chairs', description: null, assigned_to: 'u2', completed_by: null, completed_on_behalf: false, status: 'pending', proof_photo_url: null, depends_on: [], sort_order: 2, required_skill: null, estimated_minutes: 20, actual_minutes: null, execution_mode: 'parallel', started_at: null, completed_at: null, created_at: '' },
  ];

  it('calculates average completion time by task type', () => {
    const stats = computeTaskStats(tasks);
    const soundStats = stats.find((s) => s.taskType === 'Sound Board');
    expect(soundStats?.avgMinutes).toBe(15); // (12 + 18) / 2
  });

  it('excludes incomplete tasks from averages', () => {
    const stats = computeTaskStats(tasks);
    // General tasks (no required_skill) shouldn't appear since t3 is pending
    const generalStats = stats.find((s) => s.taskType === 'General');
    expect(generalStats).toBeUndefined();
  });
});

describe('computeEquipmentStats', () => {
  const equipment: Equipment[] = [
    { id: '1', name: 'Mixer', description: null, category: 'Audio', photo_url: null, status: 'available', current_holder_id: null, created_by: 'u1', created_at: '', updated_at: '' },
    { id: '2', name: 'Projector', description: null, category: 'Visual', photo_url: null, status: 'in_use', current_holder_id: 'u2', created_by: 'u1', created_at: '', updated_at: '' },
    { id: '3', name: 'Lights', description: null, category: 'Lighting', photo_url: null, status: 'maintenance', current_holder_id: null, created_by: 'u1', created_at: '', updated_at: '' },
    { id: '4', name: 'Ghost', description: null, category: 'Other', photo_url: null, status: 'in_use', current_holder_id: null, created_by: 'u1', created_at: '', updated_at: '' },
  ];

  it('counts equipment by status', () => {
    const stats = computeEquipmentStats(equipment);
    expect(stats.totalItems).toBe(4);
    expect(stats.available).toBe(1);
    expect(stats.inUse).toBe(2);
    expect(stats.maintenance).toBe(1);
  });

  it('detects unaccounted equipment', () => {
    const stats = computeEquipmentStats(equipment);
    expect(stats.unaccounted).toBe(1); // in_use but no holder
  });
});

describe('computeCapacityInsight', () => {
  it('returns insufficient data message with < 3 events', () => {
    const result = computeCapacityInsight(events.slice(0, 2), [], []);
    expect(result.needMorePeople).toBe(false);
    expect(result.reason).toContain('Not enough data');
  });
});
