import type { Event, ClockIn, Task, Profile } from '../../src/types/database';
import {
  computePunctualityStats,
  computeTaskDurationStats,
  computeWhoDidWhatByMember,
  computeWhoDidWhatByEvent,
} from '../../src/services/analyticsV2';

// --- Mock data factories ---

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    title: 'Sunday Service',
    description: null,
    event_type: 'service',
    template_id: null,
    starts_at: '2026-04-06T08:00:00Z',
    ends_at: '2026-04-06T10:00:00Z',
    clock_in_time: null,
    status: 'completed',
    created_by: 'admin-1',
    created_at: '2026-04-01T00:00:00Z',
    updated_at: '2026-04-01T00:00:00Z',
    ...overrides,
  };
}

function makeClockIn(overrides: Partial<ClockIn> = {}): ClockIn {
  return {
    id: 'ci-1',
    event_id: 'evt-1',
    user_id: 'user-1',
    selfie_url: 'https://example.com/selfie.jpg',
    late_status: 'on_time',
    clocked_in_at: '2026-04-06T07:50:00Z',
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    event_id: 'evt-1',
    title: 'Setup Audio',
    description: null,
    assigned_to: 'user-1',
    completed_by: 'user-1',
    completed_on_behalf: false,
    status: 'completed',
    proof_photo_url: null,
    depends_on: [],
    sort_order: 0,
    required_skill: 'Audio',
    estimated_minutes: 15,
    actual_minutes: 20,
    execution_mode: 'parallel',
    started_at: '2026-04-06T07:55:00Z',
    completed_at: '2026-04-06T08:15:00Z',
    created_at: '2026-04-01T00:00:00Z',
    ...overrides,
  };
}

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'user-1',
    full_name: 'Alice Smith',
    avatar_url: null,
    phone: null,
    role: 'member',
    is_active: true,
    push_token: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

// ==========================================
// R13.1 — computePunctualityStats
// ==========================================

describe('computePunctualityStats', () => {
  const alice = makeProfile({ id: 'user-1', full_name: 'Alice Smith' });
  const bob = makeProfile({ id: 'user-2', full_name: 'Bob Jones' });

  test('early clock-in produces negative diffMinutes', () => {
    const events = [makeEvent({ id: 'evt-1', starts_at: '2026-04-06T08:00:00Z' })];
    const clockIns = [
      makeClockIn({ event_id: 'evt-1', user_id: 'user-1', clocked_in_at: '2026-04-06T07:50:00Z' }),
    ];
    const result = computePunctualityStats(events, clockIns, [alice]);
    expect(result.memberStats[0].records[0].diffMinutes).toBe(-10);
  });

  test('late clock-in produces positive diffMinutes', () => {
    const events = [makeEvent({ id: 'evt-1', starts_at: '2026-04-06T08:00:00Z' })];
    const clockIns = [
      makeClockIn({ event_id: 'evt-1', user_id: 'user-1', clocked_in_at: '2026-04-06T08:15:00Z' }),
    ];
    const result = computePunctualityStats(events, clockIns, [alice]);
    expect(result.memberStats[0].records[0].diffMinutes).toBe(15);
  });

  test('multiple events and members produce correct averages', () => {
    const evt1 = makeEvent({ id: 'evt-1', title: 'Event 1', starts_at: '2026-04-06T08:00:00Z' });
    const evt2 = makeEvent({ id: 'evt-2', title: 'Event 2', starts_at: '2026-04-07T08:00:00Z' });
    const evt3 = makeEvent({ id: 'evt-3', title: 'Event 3', starts_at: '2026-04-08T08:00:00Z' });

    const clockIns = [
      // Alice: -10, +5, 0 => avg = -5/3 = -1.667
      makeClockIn({ id: 'ci-1', event_id: 'evt-1', user_id: 'user-1', clocked_in_at: '2026-04-06T07:50:00Z' }),
      makeClockIn({ id: 'ci-2', event_id: 'evt-2', user_id: 'user-1', clocked_in_at: '2026-04-07T08:05:00Z' }),
      makeClockIn({ id: 'ci-3', event_id: 'evt-3', user_id: 'user-1', clocked_in_at: '2026-04-08T08:00:00Z' }),
      // Bob: +10, -5 => avg = 5/2 = 2.5
      makeClockIn({ id: 'ci-4', event_id: 'evt-1', user_id: 'user-2', clocked_in_at: '2026-04-06T08:10:00Z' }),
      makeClockIn({ id: 'ci-5', event_id: 'evt-2', user_id: 'user-2', clocked_in_at: '2026-04-07T07:55:00Z' }),
    ];

    const result = computePunctualityStats([evt1, evt2, evt3], clockIns, [alice, bob]);

    const aliceStats = result.memberStats.find((s) => s.memberId === 'user-1');
    const bobStats = result.memberStats.find((s) => s.memberId === 'user-2');

    expect(aliceStats).toBeDefined();
    expect(aliceStats!.totalEvents).toBe(3);
    expect(aliceStats!.avgDiffMinutes).toBeCloseTo(-5 / 3, 2);

    expect(bobStats).toBeDefined();
    expect(bobStats!.totalEvents).toBe(2);
    expect(bobStats!.avgDiffMinutes).toBeCloseTo(2.5, 2);

    // Per-event averages
    const evt1Avg = result.perEventAvg.find((e) => e.eventId === 'evt-1');
    expect(evt1Avg).toBeDefined();
    // evt-1: Alice -10, Bob +10 => avg = 0
    expect(evt1Avg!.avgDiffMinutes).toBeCloseTo(0, 2);
  });

  test('member within 5min threshold counted as onTime', () => {
    const events = [makeEvent({ id: 'evt-1', starts_at: '2026-04-06T08:00:00Z' })];
    const clockIns = [
      makeClockIn({ event_id: 'evt-1', user_id: 'user-1', clocked_in_at: '2026-04-06T08:03:00Z' }),
    ];
    const result = computePunctualityStats(events, clockIns, [alice]);
    expect(result.memberStats[0].onTimeCount).toBe(1);
    expect(result.memberStats[0].lateCount).toBe(0);
    expect(result.memberStats[0].earlyCount).toBe(0);
  });

  test('empty arrays return empty result', () => {
    const result = computePunctualityStats([], [], []);
    expect(result.memberStats).toEqual([]);
    expect(result.perEventAvg).toEqual([]);
    expect(result.overallAvgMinutes).toBe(0);
  });

  test('uses clock_in_time when available instead of starts_at', () => {
    const events = [
      makeEvent({
        id: 'evt-1',
        starts_at: '2026-04-06T08:00:00Z',
        clock_in_time: '2026-04-06T07:30:00Z',
      }),
    ];
    const clockIns = [
      makeClockIn({ event_id: 'evt-1', user_id: 'user-1', clocked_in_at: '2026-04-06T07:40:00Z' }),
    ];
    const result = computePunctualityStats(events, clockIns, [alice]);
    // Expected: 07:40 - 07:30 = +10 minutes (late relative to clock_in_time)
    expect(result.memberStats[0].records[0].diffMinutes).toBe(10);
    expect(result.memberStats[0].records[0].expectedTime).toBe('2026-04-06T07:30:00Z');
  });
});

// ==========================================
// R13.2 — computeTaskDurationStats
// ==========================================

describe('computeTaskDurationStats', () => {
  test('groups by skill and computes averages correctly', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Audio', actual_minutes: 10, estimated_minutes: 15 }),
      makeTask({ id: 't2', required_skill: 'Audio', actual_minutes: 20, estimated_minutes: 15 }),
      makeTask({ id: 't3', required_skill: 'Audio', actual_minutes: 30, estimated_minutes: 15 }),
    ];
    const result = computeTaskDurationStats(tasks);
    const audioStats = result.find((s) => s.taskType === 'Audio');

    expect(audioStats).toBeDefined();
    expect(audioStats!.avgActualMinutes).toBe(20);
    expect(audioStats!.avgEstimatedMinutes).toBe(15);
    // accuracy = min(20,15)/max(20,15)*100 = 15/20*100 = 75
    expect(audioStats!.estimateAccuracyPct).toBe(75);
    expect(audioStats!.sampleCount).toBe(3);
  });

  test('tasks with no estimated_minutes have 0 accuracy', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: 'Lighting', actual_minutes: 10, estimated_minutes: null }),
      makeTask({ id: 't2', required_skill: 'Lighting', actual_minutes: 20, estimated_minutes: null }),
    ];
    const result = computeTaskDurationStats(tasks);
    const stats = result.find((s) => s.taskType === 'Lighting');

    expect(stats).toBeDefined();
    expect(stats!.estimateAccuracyPct).toBe(0);
    expect(stats!.avgEstimatedMinutes).toBe(0);
  });

  test('null required_skill grouped as General', () => {
    const tasks = [
      makeTask({ id: 't1', required_skill: null, actual_minutes: 15, estimated_minutes: 10 }),
    ];
    const result = computeTaskDurationStats(tasks);
    expect(result.find((s) => s.taskType === 'General')).toBeDefined();
  });

  test('only completed tasks with actual_minutes included', () => {
    const tasks = [
      makeTask({ id: 't1', status: 'completed', actual_minutes: 10 }),
      makeTask({ id: 't2', status: 'pending', actual_minutes: null }),
      makeTask({ id: 't3', status: 'completed', actual_minutes: null }),
    ];
    const result = computeTaskDurationStats(tasks);
    expect(result.length).toBe(1);
    expect(result[0].sampleCount).toBe(1);
  });
});

// ==========================================
// R13.3 — computeWhoDidWhatByMember
// ==========================================

describe('computeWhoDidWhatByMember', () => {
  const alice = makeProfile({ id: 'user-1', full_name: 'Alice Smith' });

  test('member with completed tasks across events returns both entries', () => {
    const evt1 = makeEvent({ id: 'evt-1', title: 'Event 1', starts_at: '2026-04-06T08:00:00Z' });
    const evt2 = makeEvent({ id: 'evt-2', title: 'Event 2', starts_at: '2026-04-07T08:00:00Z' });
    const tasks = [
      makeTask({ id: 't1', event_id: 'evt-1', title: 'Setup Audio', completed_by: 'user-1', actual_minutes: 20 }),
      makeTask({ id: 't2', event_id: 'evt-2', title: 'Setup Lights', completed_by: 'user-1', actual_minutes: 15 }),
    ];

    const result = computeWhoDidWhatByMember(tasks, [evt1, evt2], [alice]);
    const aliceResult = result.find((m) => m.memberId === 'user-1');

    expect(aliceResult).toBeDefined();
    expect(aliceResult!.tasks.length).toBe(2);
    expect(aliceResult!.tasks[0].eventTitle).toBe('Event 1');
    expect(aliceResult!.tasks[1].eventTitle).toBe('Event 2');
  });

  test('totalMinutes sums actual_minutes across all tasks', () => {
    const evt1 = makeEvent({ id: 'evt-1' });
    const tasks = [
      makeTask({ id: 't1', event_id: 'evt-1', completed_by: 'user-1', actual_minutes: 20 }),
      makeTask({ id: 't2', event_id: 'evt-1', completed_by: 'user-1', actual_minutes: 15 }),
      makeTask({ id: 't3', event_id: 'evt-1', completed_by: 'user-1', actual_minutes: null }),
    ];

    const result = computeWhoDidWhatByMember(tasks, [evt1], [alice]);
    const aliceResult = result.find((m) => m.memberId === 'user-1');
    expect(aliceResult!.totalMinutes).toBe(35);
  });

  test('members with no completed tasks have empty tasks array', () => {
    const evt1 = makeEvent({ id: 'evt-1' });
    const bob = makeProfile({ id: 'user-2', full_name: 'Bob Jones' });
    const tasks = [
      makeTask({ id: 't1', event_id: 'evt-1', completed_by: 'user-1', status: 'completed' }),
    ];

    const result = computeWhoDidWhatByMember(tasks, [evt1], [alice, bob]);
    const bobResult = result.find((m) => m.memberId === 'user-2');
    expect(bobResult).toBeDefined();
    expect(bobResult!.tasks).toEqual([]);
    expect(bobResult!.totalTasks).toBe(0);
  });
});

// ==========================================
// R13.3 — computeWhoDidWhatByEvent
// ==========================================

describe('computeWhoDidWhatByEvent', () => {
  const alice = makeProfile({ id: 'user-1', full_name: 'Alice Smith' });
  const bob = makeProfile({ id: 'user-2', full_name: 'Bob Jones' });

  test('event with tasks completed by multiple members', () => {
    const evt1 = makeEvent({ id: 'evt-1', title: 'Sunday Service', starts_at: '2026-04-06T08:00:00Z' });
    const tasks = [
      makeTask({ id: 't1', event_id: 'evt-1', title: 'Setup Audio', completed_by: 'user-1', actual_minutes: 20, status: 'completed' }),
      makeTask({ id: 't2', event_id: 'evt-1', title: 'Setup Lights', completed_by: 'user-2', actual_minutes: 15, status: 'completed' }),
      makeTask({ id: 't3', event_id: 'evt-1', title: 'Check Cables', completed_by: 'user-1', actual_minutes: 10, status: 'completed' }),
    ];

    const result = computeWhoDidWhatByEvent(tasks, [evt1], [alice, bob]);
    const event = result.find((e) => e.eventId === 'evt-1');

    expect(event).toBeDefined();
    expect(event!.assignments.length).toBe(3);
    expect(event!.assignments.find((a) => a.taskTitle === 'Setup Audio')?.memberName).toBe('Alice Smith');
    expect(event!.assignments.find((a) => a.taskTitle === 'Setup Lights')?.memberName).toBe('Bob Jones');
  });

  test('task with no assigned member shows Unassigned', () => {
    const evt1 = makeEvent({ id: 'evt-1' });
    const tasks = [
      makeTask({
        id: 't1',
        event_id: 'evt-1',
        title: 'Unassigned Task',
        assigned_to: null,
        completed_by: null,
        status: 'completed',
      }),
    ];

    const result = computeWhoDidWhatByEvent(tasks, [evt1], [alice]);
    const event = result.find((e) => e.eventId === 'evt-1');
    const assignment = event!.assignments.find((a) => a.taskTitle === 'Unassigned Task');

    expect(assignment!.memberId).toBe('Unassigned');
    expect(assignment!.memberName).toBe('Unassigned');
  });

  test('events sorted by date descending', () => {
    const evt1 = makeEvent({ id: 'evt-1', title: 'Earlier', starts_at: '2026-04-01T08:00:00Z' });
    const evt2 = makeEvent({ id: 'evt-2', title: 'Later', starts_at: '2026-04-08T08:00:00Z' });
    const tasks = [
      makeTask({ id: 't1', event_id: 'evt-1', completed_by: 'user-1', status: 'completed' }),
      makeTask({ id: 't2', event_id: 'evt-2', completed_by: 'user-1', status: 'completed' }),
    ];

    const result = computeWhoDidWhatByEvent(tasks, [evt1, evt2], [alice]);
    expect(result[0].eventId).toBe('evt-2'); // Later first
    expect(result[1].eventId).toBe('evt-1');
  });
});
