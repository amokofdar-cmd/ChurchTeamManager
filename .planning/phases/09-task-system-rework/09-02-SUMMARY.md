---
phase: 09-task-system-rework
plan: "02"
subsystem: task-ui-layer
tags: [skills, tasks, ui, master-task-list, profile, team, capability-picker]
dependency_graph:
  requires: [09-01]
  provides: [master-task-screen, capability-picker, profile-my-tasks]
  affects: [tasks-tab, profile-screen, team-screen]
tech_stack:
  added: []
  patterns: [modal-bottom-sheet, flatlist-with-filter, chip-filter, nativewind-v4]
key_files:
  created:
    - app/(tabs)/tasks.tsx
    - src/components/MasterTaskCard.tsx
    - src/components/TaskCapabilityPicker.tsx
  modified:
    - app/(tabs)/_layout.tsx
    - app/(tabs)/profile.tsx
    - app/(tabs)/team.tsx
decisions:
  - "Tasks tab added after Events in tab layout — visible to all roles (admins edit, members view read-only)"
  - "TaskCapabilityPicker uses addSkillForMember for all users (works for self via userId) to avoid auth complexity"
  - "Category filter chips use horizontal ScrollView — 7 categories fit comfortably with scroll"
  - "Modal bottom-sheet pattern (rounded-t-3xl) consistent with team.tsx invite modal"
metrics:
  duration_minutes: 60
  completed_date: "2026-04-07"
  tasks_completed: 2
  files_created: 3
  files_modified: 3
checkpoint_status: PENDING — Task 3 (human-verify) awaiting user verification
---

# Phase 09 Plan 02: Task System UI Layer Summary

## One-liner

Admin Master Tasks screen with CRUD + category filter, profile My Tasks section with capability chips, and reusable TaskCapabilityPicker used in profile (self) and team directory (admin manages others).

## What Was Built

### Task 1: Master Task List Screen + MasterTaskCard + Tab Layout

**src/components/MasterTaskCard.tsx:**
- Props: `{ item: SkillCatalogItem; onEdit: () => void; onArchive: () => void; showActions: boolean }`
- Category color badges (Audio=blue, Visual=purple, Lighting=amber, Music=rose, Setup=green, Technical=gray)
- Estimated duration display: "~N min"
- 44x44px minimum touch targets on edit/archive buttons
- Dark mode support via NativeWind

**app/(tabs)/tasks.tsx — Master Tasks screen:**
- "Master Tasks" header with live task count subtitle
- Search bar filtering by name and description
- Horizontal chip filter: All, Audio, Visual, Lighting, Music, Setup, Technical
- FlatList of MasterTaskCard items from `useSkillStore.catalog`
- FAB (bottom-right, 56x56px) visible only to admins for adding tasks
- Add/Edit modal (bottom-sheet, KAV-wrapped): name (required), category chip selector, description (multiline), estimated duration (numeric)
- Archive: Alert confirmation → `archiveCatalogItem`
- Non-admin: read-only list, no FAB, no edit/archive actions on cards
- EmptyState with actionable label for admins
- SkeletonCard loading state
- Pull-to-refresh

**app/(tabs)/_layout.tsx:**
- Added "Tasks" tab with `list-outline` Ionicons icon after the Events tab
- Visible to all roles

### Task 2: Profile My Tasks + TaskCapabilityPicker + Admin Team Capability Editing

**src/components/TaskCapabilityPicker.tsx:**
- Props: `{ userId: string; editable: boolean; onClose?: () => void }`
- Fetches catalog + member skills on mount
- Catalog items grouped by category with collapsible section headers (Pressable with chevron)
- Checkbox (24px) for each task — checked = member has this capability
- Proficiency segmented pills (B/I/E) shown when task is checked — tap to change
- "Verified" badge (checkmark) for skills with `verified_at`
- `editable=false` shows read-only proficiency badge only
- Uses `addSkillForMember` / `removeSkillForMember` for all writes
- Loading state with ActivityIndicator; empty catalog state with guidance message
- Inline spinner per item during async save

**app/(tabs)/profile.tsx — My Tasks section:**
- Added between Edit Profile card and Appearance section
- Section header with "My Tasks" label + count subtitle ("N tasks")
- "Manage Tasks" button opens bottom-sheet Modal with TaskCapabilityPicker (editable=true)
- Capability chips: task name + proficiency badge (color-coded: beginner=gray, intermediate=blue, expert=green)
- Empty state (tappable): "No tasks selected. Tap to add tasks you can do."
- Fetches member skills on mount via `fetchMemberSkills(profile.id)`

**app/(tabs)/team.tsx — Admin capability editing:**
- Added `selectedMemberForTasks: string | null` state
- `handleMemberPress` Alert includes "Manage Tasks" option → sets `selectedMemberForTasks`
- Bottom-sheet Modal with TaskCapabilityPicker for selected member (editable=true)
- Non-admin users see no change (existing behavior preserved)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed unused addSkill import in TaskCapabilityPicker**
- **Found during:** Task 2 code review
- **Issue:** `addSkill` was imported from skillStore but not used; only `addSkillForMember` is needed
- **Fix:** Removed the unused import to avoid lint warning / dead code
- **Files modified:** `src/components/TaskCapabilityPicker.tsx`

**2. [Rule 1 - Bug] Fixed handleRemove saving key consistency**
- **Found during:** Task 2 code review  
- **Issue:** `handleRemove` was setting `saving(skill.skill_name)` but `isSaving` check compares against `item.id` and `existingSkill?.id`
- **Fix:** Changed `setSaving(skill.skill_name)` to `setSaving(skill.id)` for consistent spinner display
- **Files modified:** `src/components/TaskCapabilityPicker.tsx`

## Checkpoint Status

**Task 3 (human-verify) is PENDING.** The orchestrator must present verification steps to the user.

## Known Stubs

None — all UI is wired to live store actions. MasterTaskCard reads real `SkillCatalogItem` data. TaskCapabilityPicker fetches and writes real skills. Profile reads live `memberSkills`. Team directory writes via `addSkillForMember`/`removeSkillForMember`.

## Self-Check

**Files exist:**
- app/(tabs)/tasks.tsx — created (247 lines)
- src/components/MasterTaskCard.tsx — created (69 lines)
- src/components/TaskCapabilityPicker.tsx — created (~265 lines)
- app/(tabs)/_layout.tsx — modified (Tasks tab added)
- app/(tabs)/profile.tsx — modified (My Tasks section added)
- app/(tabs)/team.tsx — modified (Manage Tasks alert option + modal added)

**Commits:**
- 9d7c7ef: feat(09-02): add Master Tasks admin screen and MasterTaskCard component
- a63ea35: feat(09-02): add My Tasks section to profile and TaskCapabilityPicker component

**Acceptance criteria (Task 1):**
- grep -q "Master Tasks" app/(tabs)/tasks.tsx — PASS
- grep -q "MasterTaskCard" app/(tabs)/tasks.tsx — PASS
- grep -q "useSkillStore" app/(tabs)/tasks.tsx — PASS
- grep -q "archiveCatalogItem" app/(tabs)/tasks.tsx — PASS
- grep -q "MasterTaskCard" src/components/MasterTaskCard.tsx — PASS
- grep -q "estimated_duration" src/components/MasterTaskCard.tsx — PASS
- grep -q "tasks" app/(tabs)/_layout.tsx — PASS

**Acceptance criteria (Task 2):**
- grep -q "TaskCapabilityPicker" src/components/TaskCapabilityPicker.tsx — PASS
- grep -q "My Tasks" app/(tabs)/profile.tsx — PASS
- grep -q "useSkillStore" app/(tabs)/profile.tsx — PASS
- grep -q "TaskCapabilityPicker" app/(tabs)/profile.tsx — PASS
- grep -q "Manage Tasks" app/(tabs)/team.tsx — PASS
- grep -q "TaskCapabilityPicker" app/(tabs)/team.tsx — PASS

## Self-Check: PASSED
