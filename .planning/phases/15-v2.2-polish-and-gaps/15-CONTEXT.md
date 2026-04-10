# Phase 15: v2.2 Polish and Gaps — Context

**Gathered:** 2026-04-10
**Status:** Ready for planning
**Source:** User spec (direct)

<domain>
## Phase Boundary

Four polish items surfaced during post-Phase-14 on-device testing:
1. Equipment photo upload — camera/gallery with Supabase Storage, required on create
2. "My Tasks" modal height — currently collapses to content, must be 80%+ screen
3. Page headers — dynamic titles instead of raw route params like `[id]` or `new`
4. Mandatory selfie clock-in — complete and harden 14-05, make CTA prominent

Scope is bounded to these four items and their direct test coverage. No new features beyond the spec.
</domain>

<decisions>
## Implementation Decisions — Locked

### Equipment Photo Upload
- Photo is **required** to create new equipment (disable save until photo present)
- Use existing `usePhotoCapture()` hook (`src/hooks/usePhotoCapture.ts`) for camera + gallery
- Use existing `uploadEquipmentPhoto(id, uri)` service (`src/services/equipment.ts:101`)
- Existing `equipment` Supabase Storage bucket + RLS (migration 005) — no new migrations needed
- Create flow: insert row → upload photo → update row with `photo_url` (existing pattern)
- Edit flow: allow re-upload from `equipment/[id]` detail screen
- `EquipmentCard.tsx` and `equipment/[id]` already render `photo_url` — verify visually
- Default 3D box icon remains as fallback only when `photo_url` is null (legacy rows)

### TaskCapabilityPicker Modal Fix
- Both call sites (`profile.tsx:306`, `team.tsx:246`) currently use `maxHeight: '85%'` but no explicit `height`/`minHeight` → collapses to content
- Fix: give inner `View` explicit `height: '85%'` (or `flex: 1` inside a `justify-end` container), ensure `TaskCapabilityPicker`'s `ScrollView` has a bounded parent
- Modal stays a slide-up bottom sheet; not full-screen
- Category list must remain scrollable inside the modal

### Page Headers (Expo Router)
- Use `<Stack.Screen options={{ title: … }} />` inside each screen component
- `equipment/[id]`: title = `selectedItem.name` (fallback "Equipment" while loading)
- `equipment/new`: static title = "Add Equipment"
- `event/[id]`: title = `selectedEvent.title` (fallback "Event" while loading)
- `event/new`: static title = "Create Event"
- Respect existing `_layout.tsx` `headerStyle` (white bg, 600 weight)

### Mandatory Selfie Clock-In (complete 14-05)
- `clock_ins.selfie_url` is already `NOT NULL` at DB level (migration 003)
- `enhancedClockIn()` already requires `selfieUrl: string` param
- Missing: runtime guard to reject empty strings before DB insert
- UI: Clock-In button currently a small `Button` next to "Attendance (N)" — upgrade to prominent CTA **card** at top of event detail when `!isClocked` and event is active/upcoming
- Use existing `SelfieCamera` component — no new camera work
- Verify no bypass code path (grep for any `clock_ins` insert that doesn't route through `enhancedClockIn`)
- Live feed already renders selfie + name + time + late badge — verify only

### Claude's Discretion
- Exact styling/size of the prominent Clock-In CTA card (follow existing design tokens)
- Which `View`/`height` pattern to use for the modal fix
- Test file locations (follow existing `src/__tests__/*.test.ts` pattern)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before implementing.**

### Project
- `CLAUDE.md` — tech stack, quality gates, design principles
- `.planning/PROJECT.md` — project mission
- `.planning/phases/14-user-feedback-fixes/14-05-PLAN.md` — previous selfie work

### Equipment
- `src/services/equipment.ts` — `createEquipment`, `uploadEquipmentPhoto`
- `src/stores/equipmentStore.ts` — `createEquipment` action
- `src/components/EquipmentCard.tsx` — photo display
- `app/equipment/new.tsx` — create form
- `app/equipment/[id].tsx` — detail view
- `supabase/migrations/002_equipment.sql` — equipment table
- `supabase/migrations/005_storage_path_restrictions.sql` — equipment bucket RLS

### Skills Modal
- `src/components/TaskCapabilityPicker.tsx`
- `app/(tabs)/profile.tsx` (first call site)
- `app/(tabs)/team.tsx` (second call site)

### Expo Router
- `app/equipment/_layout.tsx`, `app/event/_layout.tsx`
- `app/equipment/[id].tsx`, `app/equipment/new.tsx`
- `app/event/[id].tsx`, `app/event/new.tsx`

### Clock-In
- `app/event/[id].tsx` — `handleClockIn`, `handleSelfieAccept`
- `src/stores/eventStore.ts` — `clockIn` action
- `src/services/clockIn.ts` — `enhancedClockIn`
- `src/components/SelfieCamera.tsx`
- `supabase/migrations/003_events_tasks.sql` — `clock_ins.selfie_url NOT NULL`
- `app/(tabs)/index.tsx` — live feed rendering

</canonical_refs>

<specifics>
## Specific Ideas

- Equipment create must be blocked (button disabled) until a photo is captured
- Modal minimum height: 80% of screen; target 85%
- "Create Event" and "Add Equipment" are exact title strings
- Clock-in CTA: prominent banner/card at top of event detail with camera icon
- Late clock-ins already have `LateBadge` rendering — verify in tests

</specifics>

<deferred>
## Deferred Ideas

- None — spec covers phase scope

</deferred>

## Constraints (apply to every plan)

- Do NOT run `npx expo install --fix`
- Do NOT use top-level imports for `expo-auth-session`
- Run `npm test` after changes
- Commit after each plan (atomic per-plan commits)
- TypeScript strict mode, no `any`
- Match existing NativeWind/dark-mode patterns

---

*Phase: 15-v2.2-polish-and-gaps*
*Context gathered: 2026-04-10 via direct user spec*
