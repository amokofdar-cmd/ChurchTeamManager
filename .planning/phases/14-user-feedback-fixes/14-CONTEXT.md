# Phase 14: User Feedback Fixes - Context

**Gathered:** 2026-04-08
**Status:** Ready for planning
**Source:** Direct user feedback from physical device testing

<domain>
## Phase Boundary

This phase addresses 8 feedback items from physical device testing of v2.0. All items are UX improvements, permission fixes, or missing features discovered during real-world use. No new architectural patterns — builds on existing Supabase + Expo + Zustand stack.

</domain>

<decisions>
## Implementation Decisions

### 1. Home Screen Redesign
- WHEN EVENT IS ACTIVE: Live command center — clock-in feed showing each person's selfie + name + clock-in time, tasks in progress (green), completed (checkmark), remaining, notification stream. If user hasn't clocked in, show prominent "Clock In" button.
- WHEN NO EVENT IS ACTIVE: Upcoming events, quick stats, recent activity.
- Home screen is `app/(tabs)/index.tsx` (currently redirects or shows events)

### 2. Event Creation Form Fixes
- Date/time: scrollable pickers, NOT text input. Use `@react-native-community/datetimepicker` or equivalent.
- Tasks: do NOT pre-fill. Empty list, admin adds from master task list per event.
- Equipment: do NOT pre-fill. Admin adds per event from inventory.
- Clean up header visually.
- Event creation form is `app/event/new.tsx`

### 3. Task Permissions + Proficiency Model
- Both admin AND members can create tasks in master list. ONLY admin creates events.
- Three proficiency levels per person per task: "Can Do" (primary), "Can Help" (assist after finishing own task), "Can't Do" (never assigned)
- Admin can assign/change ANY member's proficiency. Members set their own.
- Auto-assignment prioritizes "Can Do" first, then "Can Help" for reassignment.
- Current proficiency model uses beginner/intermediate/expert — needs migration to Can Do / Can Help / Can't Do
- RLS policy for skill_catalog INSERT needs updating to allow members

### 4. Inventory — Photos + Handoff
- Equipment photo upload (camera/gallery, Supabase Storage) — already partially implemented in `src/services/equipment.ts:uploadEquipmentPhoto`
- Every item has "current holder" field — already in schema
- Handoff: either person initiates, logs transfer with timestamp — existing handoff flow in equipment service
- "My Equipment" filter for members — new filter on equipment list
- Transfer history per item — existing equipment_handoffs table

### 5. Clock-In with Mandatory Selfie
- No selfie = no clock-in. Proof of attendance. Already enforced in clock-in flow.
- Selfie stored in Supabase Storage with timestamp — already implemented
- Selfie + name + time appears in home screen live feed during active event — new UI in home screen
- Late clock-ins visually marked differently in feed — use `late_status` field

### 6. Team Invite Flow
- Admin enters email → invite sent → new user signs up with that email → auto-added to team
- Show pending/accepted status in team directory
- Existing `inviteMember()` in profiles.ts calls edge function
- Need: pending invites tracking, status display in team directory

### 7. Analytics Access Control
- Admin: all members' data, filter by person, team-wide aggregates
- Regular member: only their own analytics
- Person-filter dropdown for admin
- Currently analytics shows all data to everyone — need role-based filtering

### 8. Notifications
- All 8 types already implemented in teamNotifications.ts and notificationQueue.ts
- Need: selfie reference in clock-in notification content
- Verify all 8 types fire correctly end-to-end

### Claude's Discretion
- Implementation order of the 8 items (suggest grouping by data layer / UI / permissions)
- Whether to split into multiple plans or single plan
- DateTimePicker library choice (prefer @react-native-community/datetimepicker)
- How to handle proficiency migration (in-place update vs new column)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Database Schema
- `supabase/migrations/001_profiles.sql` — Profile schema + RLS
- `supabase/migrations/003_events_tasks.sql` — Events, tasks, clock-ins + RLS
- `supabase/migrations/004_skills.sql` — Skills + catalog + RLS
- `supabase/migrations/009_rsvp_and_task_assignments.sql` — RSVPs + task assignments
- `supabase/migrations/010_enhanced_events.sql` — Event tasks/equipment
- `supabase/migrations/010_skill_catalog_extended.sql` — Extended catalog RLS
- `supabase/migrations/011_clock_in_late_and_task_ordering.sql` — Late status + ordering

### Services
- `src/services/events.ts` — Event CRUD + enhanced creation
- `src/services/clockIn.ts` — Enhanced clock-in with late detection
- `src/services/assignmentEngine.ts` — Smart task assignment
- `src/services/teamNotifications.ts` — All 8 notification types
- `src/services/notificationQueue.ts` — Offline queue
- `src/services/equipment.ts` — Equipment CRUD + photo upload
- `src/services/profiles.ts` — Profile management + avatar upload
- `src/services/skills.ts` — Skills/catalog CRUD

### Types
- `src/types/database.ts` — All TypeScript types (Profile, Event, Task, Skill, etc.)

### UI Screens
- `app/(tabs)/index.tsx` — Home/dashboard (to be redesigned)
- `app/event/new.tsx` — Event creation form (to be fixed)
- `app/(tabs)/tasks.tsx` — Master task list
- `app/(tabs)/inventory.tsx` — Equipment list
- `app/(tabs)/analytics.tsx` — Analytics dashboard
- `app/(tabs)/team.tsx` — Team directory
- `app/event/[id].tsx` — Event detail with clock-in + tasks

### Stores
- `src/stores/eventStore.ts` — Event state management
- `src/stores/skillStore.ts` — Skill/catalog state

</canonical_refs>

<specifics>
## Specific Ideas

- Home screen should feel like a "mission control" during live events
- Proficiency rename: beginner→Can't Do, intermediate→Can Help, expert→Can Do (or add new column)
- My Equipment filter should be a toggle, not a separate screen
- Person-filter in analytics should be a dropdown at top of screen

</specifics>

<deferred>
## Deferred Ideas

- None — all 8 feedback items are in scope for this phase

</deferred>

---

*Phase: 14-user-feedback-fixes*
*Context gathered: 2026-04-08 via user feedback from physical device testing*
