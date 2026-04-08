---
phase: 12-live-event-tracking-notifications
reviewed: 2026-04-08T14:30:00Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - src/services/liveTaskTracking.ts
  - src/services/nextTaskSuggestion.ts
  - src/services/notificationQueue.ts
  - src/services/skillGapDetection.ts
  - src/services/teamNotifications.ts
  - app/event/[id].tsx
  - __tests__/services/liveTaskTracking.test.ts
  - __tests__/services/nextTaskSuggestion.test.ts
  - __tests__/services/skillGapDetection.test.ts
  - __tests__/services/teamNotifications.test.ts
findings:
  critical: 0
  warning: 4
  info: 3
  total: 7
status: issues_found
---

# Phase 12: Code Review Report

**Reviewed:** 2026-04-08T14:30:00Z
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Phase 12 introduces live task tracking (start/complete with timing), next-task suggestion engine, skill gap detection, team notifications, and an offline notification queue. The service layer code is generally clean -- the pure functions (`suggestNextTask`, `detectSkillGaps`) are well-structured with clear algorithms and good test coverage. The notification queue handles offline resilience correctly.

The main concerns are: (1) a dead parameter in `suggestNextTask` that suggests incomplete integration, (2) missing React hook dependencies in the event detail screen that could cause stale closures, (3) stale state usage after async operations in the task completion handler, and (4) silent error swallowing across the notification layer with zero observability.

## Warnings

### WR-01: Dead parameter in suggestNextTask -- `assignments` is never used

**File:** `src/services/nextTaskSuggestion.ts:23`
**Issue:** The `assignments` parameter of type `TaskAssignment[]` is accepted by `suggestNextTask` but never referenced in the function body. This suggests either incomplete implementation (e.g., should filter out already-assigned tasks) or an unnecessary parameter. The test file also creates `makeAssignment` helpers but always passes an empty array. If the intent was to exclude tasks already assigned to other members, the filter is missing.
**Fix:** Either remove the parameter if not needed, or implement the assignment-based filtering:
```typescript
// Option A: Remove unused parameter
export function suggestNextTask(
  allTasks: Task[],
  memberSkills: Skill[],
  memberId: string
): Task | null {

// Option B: Use it to filter already-assigned tasks
const assignedTaskIds = new Set(
  assignments
    .filter((a) => a.user_id !== memberId)
    .map((a) => a.task_id)
);
const candidates = allTasks.filter(
  (task) => task.status === 'pending' && !assignedTaskIds.has(task.id)
);
```

### WR-02: Missing React hook dependencies in main useEffect

**File:** `app/event/[id].tsx:60-94`
**Issue:** The `useEffect` at line 60 depends only on `[id]` but references `profile?.id`, `fetchEventById`, `fetchClockIns`, `fetchTasks`, `addRealtimeClockIn`, `updateRealtimeTask`, and several setter functions. If `profile` changes (e.g., user logs in/out while the screen is mounted), the effect will not re-run, causing stale data. The RSVP subscription callback at line 86 also closes over a potentially stale `profile?.id`.
**Fix:** Add stable references to the dependency array. Since many of these come from Zustand stores (which return stable references), the risk is mitigated but `profile?.id` should be included:
```typescript
useEffect(() => {
  if (!id || !profile?.id) return;
  // ... existing logic
}, [id, profile?.id]);
```

### WR-03: Stale state in task completion handler

**File:** `app/event/[id].tsx:185-194`
**Issue:** After calling `fetchTasks(id)` on line 185 (which is async and triggers a state update), the code immediately uses the old `tasks` array from the closure on line 188 to build `updatedTasks`. The manual patch (`status: 'completed'`) works around this, but if other tasks changed server-side (e.g., another user completed a different task), the suggestion will be based on stale data. This is a correctness risk in a realtime collaborative environment.
**Fix:** Use the response from `completeTaskWithTracking` together with `fetchTasks` to get fresh data before computing the suggestion:
```typescript
const result = await completeTaskWithTracking(task.id, profile.id);
notifyTaskCompleted(profile.full_name, task.title, result.actualMinutes, selectedEvent?.title ?? '').catch(() => {});

// Fetch fresh task list before suggesting next
await fetchTasks(id);
// Use the store's updated tasks (or pass the result through)
const freshTasks = useEventStore.getState().tasks;
const nextTask = suggestNextTask(freshTasks, memberSkills, profile.id, assignments);
```

### WR-04: Silent error swallowing in notification services with no observability

**File:** `src/services/teamNotifications.ts:22-24` (and lines 47, 72, 95, 118, 152, 175, 198)
**Issue:** Every notification function catches all errors and silently returns an empty string. Combined with `notificationQueue.ts:113` which also has a bare `catch` that silently adds to the failed queue, there is zero observability into notification delivery failures. In production, if `expo-notifications` consistently fails (e.g., permissions revoked), the app will silently drop all notifications with no way to diagnose.
**Fix:** Add at minimum a `console.warn` in the catch blocks, or better yet, integrate with an error reporting service:
```typescript
} catch (error) {
  console.warn('[teamNotifications] Failed to send notification:', error);
  return '';
}
```

## Info

### IN-01: Unused proofPhotoUrl parameter in UI flow

**File:** `app/event/[id].tsx:183`
**Issue:** `completeTaskWithTracking` supports an optional `proofPhotoUrl` parameter, but the UI never collects or passes a proof photo when completing a task. The database schema includes `proof_photo_url` on tasks, and the CLAUDE.md design principles emphasize photo-centric workflows. This feature appears to be unimplemented in the UI.
**Fix:** Consider adding a photo capture step in the task completion flow, similar to the clock-in selfie flow. This could be a follow-up task.

### IN-02: notifyTaskCompleted message omits event title

**File:** `src/services/teamNotifications.ts:64`
**Issue:** The `eventTitle` parameter is accepted but not included in the notification body: `"completed ... in {actualMinutes} min"`. The `notifyTaskStarted` function does include the event title in its body. This is an inconsistency.
**Fix:**
```typescript
body: `${memberName} completed "${taskTitle}" in ${actualMinutes} min for ${eventTitle}`,
```

### IN-03: Notification queue test does not cover teamNotifications dispatch types

**File:** `__tests__/services/notificationQueue.test.ts`
**Issue:** The notification queue test only covers `event_reminder`, `task_assignment`, and `clock_in_reminder` dispatch types. The newer types added in this phase (`clock_in`, `task_started`, `task_completed`, `assigned`, `late_decision`, `new_event`, `skill_gap`, `late_joiner`) are not tested through the queue dispatch path. While the `teamNotifications` tests cover the individual functions, the queue's `dispatchNotification` switch statement for these types is untested.
**Fix:** Add test cases for at least one of the new notification types going through `scheduleOrQueue` to verify the switch statement wiring is correct.

---

_Reviewed: 2026-04-08T14:30:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
