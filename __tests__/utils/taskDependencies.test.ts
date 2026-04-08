import { buildDependencyGraph, getAvailableTasks, topologicalSort } from '../../src/utils/taskDependencies';
import type { Task } from '../../src/types/database';

const baseMock: Omit<Task, 'id' | 'title' | 'status' | 'depends_on' | 'sort_order'> = {
  event_id: 'e1', description: null, assigned_to: null, completed_by: null,
  completed_on_behalf: false, proof_photo_url: null, required_skill: null,
  estimated_minutes: null, actual_minutes: null, execution_mode: 'parallel' as const, started_at: null,
  completed_at: null, created_at: '',
};

const tasks: Task[] = [
  { ...baseMock, id: 'A', title: 'Set up stage', status: 'pending', depends_on: [], sort_order: 0 },
  { ...baseMock, id: 'B', title: 'Sound check', status: 'pending', depends_on: ['A'], sort_order: 1 },
  { ...baseMock, id: 'C', title: 'Light check', status: 'pending', depends_on: ['A'], sort_order: 2 },
  { ...baseMock, id: 'D', title: 'Final walkthrough', status: 'pending', depends_on: ['B', 'C'], sort_order: 3 },
];

describe('buildDependencyGraph', () => {
  it('identifies blocked tasks', () => {
    const graph = buildDependencyGraph(tasks);
    const nodeB = graph.find((n) => n.task.id === 'B');
    expect(nodeB?.isBlocked).toBe(true);
    expect(nodeB?.blockedBy).toHaveLength(1);
    expect(nodeB?.blockedBy[0].id).toBe('A');
  });

  it('identifies parallel tasks (no dependencies)', () => {
    const graph = buildDependencyGraph(tasks);
    const nodeA = graph.find((n) => n.task.id === 'A');
    expect(nodeA?.isParallel).toBe(true);
    expect(nodeA?.isBlocked).toBe(false);
  });

  it('unblocks when dependency is completed', () => {
    const updatedTasks = tasks.map((t) =>
      t.id === 'A' ? { ...t, status: 'completed' as const } : t
    );
    const graph = buildDependencyGraph(updatedTasks);
    const nodeB = graph.find((n) => n.task.id === 'B');
    expect(nodeB?.isBlocked).toBe(false);
  });

  it('D remains blocked until both B and C complete', () => {
    const updatedTasks = tasks.map((t) =>
      t.id === 'A' || t.id === 'B' ? { ...t, status: 'completed' as const } : t
    );
    const graph = buildDependencyGraph(updatedTasks);
    const nodeD = graph.find((n) => n.task.id === 'D');
    expect(nodeD?.isBlocked).toBe(true); // C still pending
  });
});

describe('getAvailableTasks', () => {
  it('returns only unblocked pending tasks', () => {
    const available = getAvailableTasks(tasks);
    expect(available).toHaveLength(1);
    expect(available[0].id).toBe('A');
  });

  it('returns B and C after A completes', () => {
    const updatedTasks = tasks.map((t) =>
      t.id === 'A' ? { ...t, status: 'completed' as const } : t
    );
    const available = getAvailableTasks(updatedTasks);
    expect(available).toHaveLength(2);
    expect(available.map((t) => t.id).sort()).toEqual(['B', 'C']);
  });
});

describe('topologicalSort', () => {
  it('sorts tasks in dependency order', () => {
    const sorted = topologicalSort(tasks);
    const ids = sorted.map((t) => t.id);

    // A must come before B and C
    expect(ids.indexOf('A')).toBeLessThan(ids.indexOf('B'));
    expect(ids.indexOf('A')).toBeLessThan(ids.indexOf('C'));

    // B and C must come before D
    expect(ids.indexOf('B')).toBeLessThan(ids.indexOf('D'));
    expect(ids.indexOf('C')).toBeLessThan(ids.indexOf('D'));
  });
});
