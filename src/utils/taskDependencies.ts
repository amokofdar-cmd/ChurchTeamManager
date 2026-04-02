import type { Task } from '../types/database';

export interface DependencyNode {
  task: Task;
  dependsOn: Task[];
  blockedBy: Task[]; // incomplete dependencies
  isBlocked: boolean;
  isParallel: boolean; // no dependencies = can run in parallel
}

export function buildDependencyGraph(tasks: Task[]): DependencyNode[] {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  return tasks.map((task) => {
    const dependsOn = (task.depends_on ?? [])
      .map((id) => taskMap.get(id))
      .filter((t): t is Task => t !== undefined);

    const blockedBy = dependsOn.filter((dep) => dep.status !== 'completed');
    const isBlocked = blockedBy.length > 0;
    const isParallel = (task.depends_on ?? []).length === 0;

    return { task, dependsOn, blockedBy, isBlocked, isParallel };
  });
}

export function getAvailableTasks(tasks: Task[]): Task[] {
  const graph = buildDependencyGraph(tasks);
  return graph
    .filter((node) => !node.isBlocked && node.task.status === 'pending')
    .map((node) => node.task);
}

export function topologicalSort(tasks: Task[]): Task[] {
  const graph = buildDependencyGraph(tasks);
  const sorted: Task[] = [];
  const visited = new Set<string>();
  const temp = new Set<string>();

  function visit(node: DependencyNode) {
    if (visited.has(node.task.id)) return;
    if (temp.has(node.task.id)) return; // cycle detected, skip

    temp.add(node.task.id);
    for (const dep of node.dependsOn) {
      const depNode = graph.find((n) => n.task.id === dep.id);
      if (depNode) visit(depNode);
    }
    temp.delete(node.task.id);
    visited.add(node.task.id);
    sorted.push(node.task);
  }

  for (const node of graph) {
    visit(node);
  }

  return sorted;
}
