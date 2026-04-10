---
phase: 14-user-feedback-fixes
plan: 04
status: complete
---

## Summary

Three parallel UX improvements: role-based analytics access control,
"My Equipment" filter on inventory, and team invite tracking with
pending/accepted status surfaced in the team directory.

## Changes Made

### Analytics access control
- **`src/hooks/useAnalytics.ts`** — added optional `filterUserId` param.
  When provided, all member-centric data (clock-ins, tasks,
  punctuality, who-did-what) is scoped to that single user before being
  passed to the compute functions. Equipment + capacity insights remain
  unfiltered (whole-team context). The effect dependency array now
  includes `filterUserId` so the hook refetches on filter change.

- **`app/(tabs)/analytics.tsx`**:
  - Reads `profile.role` from `useAuthStore`; `isAdmin` gate.
  - `selectedMember` state for the admin filter.
  - `effectiveUserId = isAdmin ? selectedMember : profile?.id` —
    members are silently locked to their own data; admins default to
    "All Members" and can filter via a horizontal chip dropdown.
  - Admin: pulls `members` from `useTeamStore` and renders the filter
    bar with one chip per member.
  - Member: shows a small "Showing your personal analytics" hint card.

### My Equipment filter
- **`app/(tabs)/inventory.tsx`**:
  - Added `showMyEquipment` state and a toggle pill above the category
    chips with `Ionicons.person` icon and proper switch role.
  - `displayItems` (memoized) filters `filteredItems` by
    `current_holder_id === profile?.id` when toggle is on.
  - Empty state copy adapts: "You don't hold any equipment / Equipment
    handed off to you will show up here." and the Add Equipment CTA
    is hidden in My Equipment mode.

### Team invites
- **`supabase/migrations/013_invites_table.sql`** — new `team_invites`
  table:
  - Columns: `id`, `email`, `invited_by` → profiles, `status` ('pending'
    | 'accepted'), `created_at`, `accepted_at`.
  - Indexes on `status` and `email`.
  - RLS on. Read open to authenticated. INSERT requires
    `profiles.role = 'admin'`. UPDATE requires admin.
  - SECURITY DEFINER trigger on `auth.users` INSERT that automatically
    flips matching pending invites to `accepted` on signup
    (case-insensitive email match).

- **`src/types/database.ts`** — added `InviteStatus` type and
  `TeamInvite` interface.

- **`src/services/profiles.ts`**:
  - `inviteMember()`: after the existing edge function call, also
    inserts a row into `team_invites` (non-fatal if it fails — the
    edge function already sent the email; tracking is auxiliary).
  - `getTeamInvites()`: new — fetches all invites ordered by
    `created_at desc`.

- **`app/(tabs)/team.tsx`**:
  - Added `pendingInvites` state and `loadInvites` callback (admin-only).
  - Loads invites on mount and refetches after a successful invite send.
  - Renders a "Pending Invites" section above the member list (admin
    only, hidden when empty), one row per invite with mail icon, email,
    and amber "Pending" badge.

## Verification

- `npx tsc --noEmit` → exit 0.
- `npm test` → 27 suites / 207 tests passing.

## Threat Mitigations

- **T-14-05** (info disclosure on analytics) — mitigated client-side via
  `filterUserId` enforcement. Note: this is *not* a hard security
  boundary — RLS on the underlying tables (events, clock_ins, tasks)
  still gates raw access. The filter ensures non-admin members only
  *see* their own aggregates in the UI.
- **T-14-06** (privilege escalation on invite INSERT) — mitigated by
  RLS policy `Admins create team_invites` requiring `role = 'admin'`.
- **T-14-07** (tampering with invite status) — mitigated by RLS UPDATE
  policy + the SECURITY DEFINER signup trigger as the only automated
  status flip path.

## Notes

The signup trigger lives in the migration so the accept flow works
without any client code: when a user signs up via Supabase Auth with an
email that has a pending invite, the trigger flips the row to
`accepted` atomically.
