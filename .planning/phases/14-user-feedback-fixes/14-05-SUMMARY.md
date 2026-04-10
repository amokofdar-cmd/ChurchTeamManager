---
phase: 14-user-feedback-fixes
plan: 05
status: code-complete-pending-human-verification
---

## Summary

Added optional `selfieUrl` parameter to `notifyClockIn` so the selfie
reference flows into the notification's `data` payload, updated the
single call site, threaded the new field through the offline notification
queue, and verified all 8 notification types are tested. Phase 14 work is
code-complete; the final checkpoint is blocking on human verification on
device.

## Changes Made

- **`src/services/teamNotifications.ts`** — `notifyClockIn` now accepts
  an optional `selfieUrl?: string`. The body string is unchanged; the
  URL goes into `content.data.selfie_url` (or `null` when omitted) so a
  notification handler with rich-content support can render the
  thumbnail without rewriting the body. JSDoc updated to document the
  rationale.

- **`src/services/notificationQueue.ts`** — `QueuedNotification` union
  now includes `selfieUrl?: string` on the `clock_in` variant, and the
  dispatch case forwards it to `notifyClockIn`. AsyncStorage payloads
  remain backwards-compatible (older queued items without the field
  simply pass `undefined`, which maps to `selfie_url: null`).

- **`app/event/[id].tsx`** — `handleSelfieAccept` already had the
  `selfieUrl` local from `uploadClockInSelfie`. The `notifyClockIn`
  call now passes it as the fourth argument.

- **`__tests__/services/teamNotifications.test.ts`** — existing tests
  updated to assert `selfie_url: null` in the data payload. New test
  case `'includes selfie_url in notification data when provided'`
  verifies the URL flows through end-to-end. Total notification tests
  now cover all 8 functions explicitly.

## All 8 notification types verified

| # | Function | Test coverage |
|---|---|---|
| 1 | `notifyNewEvent` | ✅ existing test (formatted date + title) |
| 2 | `notifyClockIn` | ✅ existing + 1 new test (selfie URL) |
| 3 | `notifyTaskStarted` | ✅ existing test |
| 4 | `notifyTaskCompleted` | ✅ existing test (with duration) |
| 5 | `notifyAssignment` | ✅ existing test |
| 6 | `notifyLateDecision` | ✅ existing tests (approved + denied) |
| 7 | `notifySkillGap` | ✅ existing test |
| 8 | `notifyLateJoiner` | ✅ existing test |
| — | error path | ✅ existing test |

## Verification

- `npx tsc --noEmit` → exit 0 (clean)
- `npm test` → 27 suites / **208** tests passing (was 207; +1 for the
  new selfie URL assertion)

## Threat Model

- **T-14-08** (selfie URL in notification payload) — accepted. Selfie
  URLs are already public via Supabase Storage; the notification data
  is only readable by the device owner (the notification recipient is
  the same authenticated user).

## Pending: Human Verification Checkpoint

Plan 14-05 is `autonomous: false` with a blocking
`checkpoint:human-verify` task. The phase is **not complete** until the
following has been verified on a physical device or simulator. Resume
signal: type `approved` after walkthrough.

### What was built (Phase 14 cumulative)

1. Proficiency model migrated to **Can Do / Can Help / Can't Do**
   (was beginner / intermediate / expert).
2. Members can create master tasks (RLS updated in 012 migration).
3. Event creation: native scrollable date/time pickers, empty
   task/equipment lists, sticky header with back arrow.
4. Home screen redesigned: live command center with selfie clock-in
   feed + task progress + Clock In CTA when an event is active;
   upcoming events list when idle.
5. Analytics access control: admins see all data with a member-filter
   dropdown; members only see their own data.
6. **My Equipment** toggle on the Inventory screen.
7. Team invite tracking: `team_invites` table with RLS + auto-accept
   trigger on signup; admin-only "Pending Invites" section in the
   directory.
8. Notifications: clock-in notification carries `selfie_url` in its
   `data` payload; all 8 notification types tested.

### How to verify on device

1. `npx expo start` (do **not** run `npx expo install --fix`).
2. Open the app on a physical device or simulator.
3. **Home tab** — with no active event, verify the upcoming events
   list renders. Create or activate an event and verify the live
   command center renders with the clock-in feed (selfies, names,
   times), task progress bar, and a green "Clock In Now" CTA when
   the current user hasn't clocked in.
4. **Event creation** — tap each of the date, time, and clock-in
   time fields and verify a native scrollable picker opens. Verify
   the task list and equipment list both start empty with
   add-from-modal CTAs. Confirm the sticky header with back arrow.
5. **Master Tasks** — sign in as a non-admin member and verify you
   can create a new master task (R14.3).
6. **Analytics** — as admin, verify the "Filter by Member" chip row
   appears at the top. Tap a member name and confirm the
   downstream cards re-scope. Sign in as a member and verify only
   your own data is shown with the "Showing your personal
   analytics" hint.
7. **Inventory** — verify the "My Equipment" toggle pill appears
   above the category chips. Toggle it and verify the list filters
   to items where you are the current holder.
8. **Team** — as admin, send an invite. Verify the email appears in
   the "Pending Invites" section above the member list with an
   amber badge.
9. **Profile** — verify each task capability chip in the "My Tasks"
   section displays the proficiency label as "Can Do" / "Can Help"
   / "Can't Do" (no more single capital letter).

When all 9 steps pass, type `approved` to close out Phase 14.
