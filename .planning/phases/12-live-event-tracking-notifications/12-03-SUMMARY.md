---
phase: 12-live-event-tracking-notifications
plan: 03
subsystem: event-detail-live-tracking
tags: [live-tracking, task-lifecycle, notifications, skill-gaps, next-task]
dependency_graph:
  requires: [12-01, 12-02]
  provides: [live-task-ui, skill-gap-detection]
  affects: [app/event/[id].tsx]
tech_stack:
  added: []
  patterns: [pure-function-service, tdd, ref-based-dedup]
key_files:
  created:
    - src/services/skillGapDetection.ts
    - __tests__/services/skillGapDetection.test.ts
  modified:
    - app/event/[id].tsx
decisions:
  - "notifySkillGap uses ref-based dedup to avoid duplicate notifications per gap task"
  - "TaskRow changed from Pressable to View wrapper with explicit action buttons for Start/Complete"
  - "Notifications are fire-and-forget (catch(() => {})) to avoid blocking UI on notification errors"
metrics:
  duration: 647s
  completed: "2026-04-08T15:59:55Z"
  tasks_completed: 2
  tasks_total: 2
  files_created: 2
  files_modified: 1
---

# Phase 12 Plan 03: Live Task Tracking UI Integration Summary

Wire task lifecycle UI (Start/Complete), next-task suggestion, late joiner detection, and skill gap warnings into event detail screen using services from Plans 01 and 02.

## Completed Tasks

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Build skillGapDetection service (TDD) | e5b6c8f | src/services/skillGapDetection.ts, __tests__/services/skillGapDetection.test.ts |
| 2 | Wire Start/Complete buttons, next-task suggestion, late joiner, skill gap into event detail | e24a52a | app/event/[id].tsx |

## Implementation Details

### Task 1: skillGapDetection Service
- Pure function `detectSkillGaps()` with zero side effects or Supabase dependency
- Accepts event tasks, clocked-in user IDs, and all skills
- Filters to pending/in_progress tasks with required_skill, checks if any clocked-in user has matching skill
- Returns `SkillGap[]` with task and requiredSkill for each uncoverable task
- 5 TDD tests: all covered, gap found, completed/skipped ignored, no-skill tasks, multiple gaps

### Task 2: Event Detail Screen Integration
- **Start Task button**: Indigo button on pending tasks during active events (assigned user or admin/lead)
- **Complete Task button**: Green button on in-progress tasks with tracked timing via `completeTaskWithTracking()`
- **Next-task suggestion**: Indigo banner appears after completing a task showing the best next task based on skills and sort order, or "All your tasks are done!" if none remain
- **Late joiner detection**: On clock-in, checks if arrival is after event start time; if late and assigned to in-progress tasks, fires `notifyLateJoiner()` for each
- **Skill gap warning**: Amber alert box above Tasks section listing tasks where no clocked-in member has the required skill
- **Notifications**: All 7 types fire from appropriate triggers (clockIn, taskStarted, taskCompleted, lateJoiner, skillGap)
- **TaskRow redesign**: Changed from single Pressable to View with explicit Start/Complete action buttons, added in-progress state (blue icon + started time), completion time display
- All new UI elements have dark mode variants and 44px minimum touch targets

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- All 5 skillGapDetection tests pass
- TypeScript compiles without errors for modified files (pre-existing errors in unrelated files unchanged)
- All 12 acceptance criteria grep checks pass
- 173/175 tests pass (2 pre-existing failures in clockIn/storage tests due to AsyncStorage mock, unrelated)

## Self-Check: PASSED
