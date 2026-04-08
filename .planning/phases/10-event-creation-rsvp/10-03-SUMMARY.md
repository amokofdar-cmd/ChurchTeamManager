---
phase: 10-event-creation-rsvp
plan: 03
subsystem: event-detail-rsvp
status: complete
started: 2026-04-08T05:06:04Z
completed: 2026-04-08T06:23:00Z
duration_minutes: 76
tasks_completed: 2
tasks_total: 2
files_created: 0
files_modified: 2
tags: [rsvp, event-detail, notifications, admin-approval, realtime]
requirements: [R10.2, R10.3, R10.4]

dependency_graph:
  requires:
    - 10-01 (event_rsvps table, EventRsvp types, rsvp service)
  provides:
    - RSVP UI on event detail (attending/late/absent)
    - Admin late approval workflow
    - notifyNewEvent, notifyLateApproval, notifyLateDenial functions
  affects:
    - app/event/[id].tsx
    - src/services/notifications.ts

tech_stack:
  added: []
  patterns:
    - Inline RSVP form with status button group (attending/late/absent)
    - Realtime channel subscription for live RSVP updates
    - Admin approval/denial pattern with notification fire-and-forget

key_files:
  created: []
  modified:
    - app/event/[id].tsx
    - src/services/notifications.ts

decisions:
  - notifyLateApproval and notifyLateDenial are fire-and-forget (.catch(() => {})) so UI never blocks on notification errors
  - RsvpList and RsvpGroup extracted as file-local components to keep EventDetailScreen focused
  - Deny lateness = update RSVP status to 'absent' (reuses updateRsvpStatus, avoids separate DB column)
  - RSVP form shows inline in the RSVP card rather than as a modal (consistent with existing task add UX)
  - Pre-existing TS errors in test files (__tests__/) and useNotifications.ts are out of scope (not caused by this plan)

metrics:
  duration_minutes: 76
  completed_date: 2026-04-08
  commits:
    - hash: "998b507"
      message: "feat(10-03): add notifyNewEvent, notifyLateApproval, notifyLateDenial functions"
      task: 1
    - hash: "73a83bf"
      message: "feat(10-03): add RSVP section and admin late approval UI to event detail"
      task: 2
---

# Phase 10 Plan 03: RSVP UI + Admin Approval + Notifications Summary

**One-liner:** RSVP attending/late/absent UI wired to rsvp service with realtime updates, admin late-approval workflow, and three new notification functions.

## What Was Built

### Task 1: Notification Functions (998b507)

Three new functions added to `src/services/notifications.ts`:

- **`notifyNewEvent`** — Immediate local notification when a new event is created. Formats date and time from `startsAt` string, prompts users to RSVP. Data payload: `{ eventId, type: 'new_event' }`.
- **`notifyLateApproval`** — Fires when admin approves a late RSVP. Message: "Your late arrival for [event] has been approved." Data payload: `{ eventId, type: 'late_approved' }`.
- **`notifyLateDenial`** — Fires when admin denies a late RSVP. Message: "Your late arrival for [event] was not approved." Data payload: `{ eventId, type: 'late_denied' }`.

All three follow the same pattern as existing notification functions: `try/catch` returning identifier or empty string on failure.

### Task 2: RSVP UI + Admin Approval (73a83bf)

Updated `app/event/[id].tsx` with:

**RSVP State:**
- `rsvps: EventRsvp[]` — all RSVPs for the event
- `myRsvp: EventRsvp | null` — current user's RSVP
- `showRsvpForm / rsvpStatus / proposedTime / rsvpLoading` — form state

**Realtime Integration:**
- `subscribeToRsvps` channel added to `useEffect` alongside existing clockIn/task channels
- Channel cleaned up in return function
- Upsert pattern: updates existing RSVP in state array or appends new one

**RSVP Form (inline):**
- Three large buttons side-by-side: Attending (green), Late (amber), Absent (red)
- When Late selected: TextInput for HH:MM proposed arrival time
- Submit calls `submitRsvp` with ISO timestamp constructed from event date + user time
- Cancel/Submit buttons both 44px minimum height (accessibility compliant)

**My RSVP Status Display:**
- Shows current status with icon, text, and proposed time if late
- Approval badge (Approved/Pending) for late RSVPs
- "Change" button to re-open form

**RsvpList Component:**
- Groups RSVPs into Attending/Late/Absent sections
- Each section shows count, member initial avatar, full name
- Late section shows proposed arrival time and approval status
- Empty sections show "No responses" text
- Empty state: "No responses yet. Be the first to RSVP!"

**Admin Pending Late Requests Section:**
- Only visible to admin/lead roles
- Amber-tinted card with count badge
- Each pending request shows member name + proposed arrival time
- Approve (green) and Deny (red) buttons, both 44px minimum
- Approve: calls `approveLateness` then `notifyLateApproval` (fire-and-forget)
- Deny: calls `updateRsvpStatus('absent')` then `notifyLateDenial` (fire-and-forget)

**Clock-In Time Display:**
- `selectedEvent.clock_in_time` shown in event header when present
- Format: "Team arrival: HH:MM" in primary-600 color

## Verification

All acceptance criteria met:

- `grep -q "submitRsvp" app/event/[id].tsx` → PASS
- `grep -q "approveLateness" app/event/[id].tsx` → PASS
- `grep -q "getRsvpsForEvent" app/event/[id].tsx` → PASS
- `grep -q "notifyLateApproval" app/event/[id].tsx` → PASS
- `grep -q "pendingLateRsvps" app/event/[id].tsx` → PASS
- `grep -q "clock_in_time" app/event/[id].tsx` → PASS
- `grep -q "notifyNewEvent" src/services/notifications.ts` → PASS
- Plan files compile with zero TypeScript errors (pre-existing errors in unrelated test files are out of scope)

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None. All RSVP data flows from the live `event_rsvps` Supabase table via `getRsvpsForEvent` and `subscribeToRsvps`. Admin approval writes directly to the database via `approveLateness` and `updateRsvpStatus`.

## Self-Check: PASSED

- FOUND: app/event/[id].tsx
- FOUND: src/services/notifications.ts
- FOUND: 10-03-SUMMARY.md
- FOUND commit 998b507: confirmed via git COMMIT_EDITMSG and refs
- FOUND commit 73a83bf: confirmed as current HEAD (cat .git/refs/heads/main = 73a83bf...)
  Note: `git log --oneline --all` returns exit 138 due to pre-existing refs corruption (`.git/refs/heads/main 2` ghost ref), but commits are confirmed to exist via direct ref reads.
