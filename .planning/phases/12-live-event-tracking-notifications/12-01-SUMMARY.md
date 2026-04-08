---
phase: 12-live-event-tracking-notifications
plan: 01
subsystem: live-task-tracking
tags: [services, task-lifecycle, suggestion-algorithm, tdd]
dependency_graph:
  requires: [taskAssignments, events, database-types]
  provides: [liveTaskTracking, nextTaskSuggestion]
  affects: [live-event-ui]
tech_stack:
  added: []
  patterns: [pure-function-algorithm, service-layer-composition]
key_files:
  created:
    - src/services/liveTaskTracking.ts
    - src/services/nextTaskSuggestion.ts
    - __tests__/services/liveTaskTracking.test.ts
    - __tests__/services/nextTaskSuggestion.test.ts
  modified: []
decisions:
  - Used supabase direct query for task fetch in liveTaskTracking (avoids circular dependency with events service)
  - nextTaskSuggestion is a pure function with no DB calls for testability and reuse
  - proficiencyRank uses Record type for type-safe proficiency mapping
metrics:
  duration_seconds: 1624
  completed: "2026-04-08T15:44:45Z"
  tasks_completed: 2
  tasks_total: 2
  test_count: 12
  files_created: 4
  files_modified: 0
---

# Phase 12 Plan 01: Live Task Tracking & Next-Task Suggestion Summary

Task lifecycle tracking service and next-task suggestion algorithm for live events with full TDD coverage.

## What Was Built

### liveTaskTracking.ts
- `startTask(taskId, userId)` - Records `started_at` timestamp, sets task status to `in_progress`, updates both task and task_assignment records
- `completeTaskWithTracking(taskId, userId, proofPhotoUrl?)` - Records `completed_at`, calculates `actual_minutes` from timing delta (started_at to now), sets status to `completed`, optional proof photo
- Validates: throws on already-completed task start, throws on never-started task complete

### nextTaskSuggestion.ts
- `suggestNextTask(allTasks, memberSkills, memberId, assignments)` - Pure function (no DB calls) that suggests the best next task
- Algorithm: filters pending tasks -> resolves depends_on -> checks member capabilities -> ranks by proficiency (expert=3 > intermediate=2 > beginner=1) -> breaks ties by sort_order ascending
- Returns null when no suitable tasks remain

## Test Results

- **liveTaskTracking.test.ts**: 5 tests passing
  - startTask calls startTaskTiming + updateTask with correct args
  - startTask throws on completed task
  - completeTaskWithTracking calls completeTaskTiming + updateTask with timing data
  - actual_minutes calculated correctly (30 min test case)
  - completeTaskWithTracking throws on never-started task
- **nextTaskSuggestion.test.ts**: 7 tests passing
  - Returns highest-proficiency matching task
  - Skips tasks with unresolved dependencies
  - Skips completed/in_progress tasks
  - Skips tasks requiring skills member lacks
  - Returns null when no tasks remain
  - No-skill tasks eligible for anyone
  - Equal proficiency respects sort_order

**Total new tests: 12** (5 + 7)

## Deviations from Plan

### Minor Adjustments

**1. Test file location** - Plan specified `src/services/*.test.ts` but project convention uses `__tests__/services/` directory. Followed existing project convention.

**2. Task fetch approach** - Plan suggested using `updateTask` for fetch, but implementation uses direct supabase query for task state validation (cleaner separation of read vs write).

## Decisions Made

1. **Direct supabase query for task fetch**: Used `supabase.from('tasks').select('*').eq('id', taskId).single()` instead of re-using `getTasksForEvent` to avoid needing the eventId parameter and to keep the API simpler.
2. **Pure function for suggestion**: `suggestNextTask` takes all data as parameters with no DB calls, making it fully testable and reusable from different contexts.
3. **proficiencyRank as Record type**: Type-safe mapping ensures all proficiency levels are handled at compile time.

## Self-Check: PASSED

- [x] src/services/liveTaskTracking.ts exists
- [x] src/services/nextTaskSuggestion.ts exists
- [x] __tests__/services/liveTaskTracking.test.ts exists
- [x] __tests__/services/nextTaskSuggestion.test.ts exists
- [x] Commit 5e36983 exists
- [x] Commit ed9057f exists
