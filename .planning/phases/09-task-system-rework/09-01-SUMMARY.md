---
phase: 09-task-system-rework
plan: "01"
subsystem: skills-data-layer
tags: [skills, capability-matching, database, service-layer, tdd]
dependency_graph:
  requires: []
  provides: [skill-catalog-crud, capability-matching-engine]
  affects: [skillStore, skills-service, database-schema]
tech_stack:
  added: []
  patterns: [pure-function-engine, tdd-red-green, supabase-rls]
key_files:
  created:
    - supabase/migrations/010_skill_catalog_extended.sql
    - supabase/all_migrations.sql
    - src/services/capabilityMatcher.ts
    - __tests__/services/skillCatalog.test.ts
    - __tests__/services/capabilityMatcher.test.ts
  modified:
    - src/types/database.ts
    - src/services/skills.ts
    - src/stores/skillStore.ts
    - __tests__/services/skills.test.ts
    - jest.config.js
decisions:
  - "Migration 010 extends skill_catalog with estimated_duration (INTEGER) and is_archived (BOOLEAN DEFAULT false)"
  - "capabilityMatcher.ts is a pure function — takes pre-fetched data, no Supabase dependency"
  - "null skill in requiredTaskNames matches all available members (any-skill tasks)"
  - "proficiencyRank helper copied (not imported) from skills.ts as planned — avoids private function coupling"
  - "jest.config.js unchanged from original (reverted back to simple config)"
metrics:
  duration_minutes: 221
  completed_date: "2026-04-06"
  tasks_completed: 2
  files_created: 5
  files_modified: 5
---

# Phase 09 Plan 01: Task System Rework — Data Layer Summary

## One-liner

Extended skill_catalog with estimated_duration/is_archived columns + admin RLS, full CRUD service layer, and pure capability matching engine with proficiency ranking and gap detection.

## What Was Built

### Task 1: Types, Migration, Service Layer, Store

**Types (src/types/database.ts):**
- `SkillCatalogItem` extended: added `estimated_duration: number | null` and `is_archived: boolean`
- New `SkillCatalogInsert` type for catalog creation
- New `SkillCatalogUpdate` type for partial updates (name, category, description, estimated_duration, is_archived)

**Migration 010 (supabase/migrations/010_skill_catalog_extended.sql):**
- `ALTER TABLE skill_catalog ADD COLUMN IF NOT EXISTS estimated_duration INTEGER`
- `ALTER TABLE skill_catalog ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false`
- RLS policy: "Admins update catalog" — admins can update any catalog item
- RLS policy: "Admins manage member skills" — admins can insert skills for any member
- RLS policy: "Admins delete member skills" — admins can delete any member's skills

**Service (src/services/skills.ts):**
- `getSkillCatalog` — now filters `is_archived = false` by default
- `getFullCatalog` — returns all catalog items including archived (for admin view)
- `addSkillToCatalog` — extended with optional `estimatedDuration` parameter
- `updateCatalogItem(id, SkillCatalogUpdate)` — full partial update via Supabase `.update().eq().select().single()`
- `archiveCatalogItem(id)` — calls `updateCatalogItem` with `{ is_archived: true }`
- `computeFailover` and `detectSPOFs` are UNCHANGED

**Store (src/stores/skillStore.ts):**
- `updateCatalogItem(id, updates)` — calls service and updates catalog state optimistically
- `archiveCatalogItem(id)` — calls service and removes item from catalog state
- `addSkillForMember(userId, skillName, proficiency)` — admin action to add skill for another member
- `removeSkillForMember(skillId)` — admin action to remove skill from any member

### Task 2: Capability Matching Engine

**src/services/capabilityMatcher.ts** — pure function, no Supabase dependency:

```typescript
matchCapabilities(
  requiredTaskNames: Array<string | null>,
  availableMemberIds: string[],
  allSkills: Skill[],
  allProfiles: Profile[]
): MatchResult
```

Algorithm:
1. For each task name: find skills matching that name AND belonging to available members
2. Sort candidates by proficiency rank (expert=3, intermediate=2, beginner=1) descending
3. `null` task name = all available members are candidates (any-skill task)
4. `isGap = true` when no candidates found
5. Coverage = (tasks with candidates / total tasks) * 100

Types exported: `CapabilityMatch`, `MatchResult`

## Test Coverage

**New test files:**
- `__tests__/services/skillCatalog.test.ts` — 9 tests for service CRUD (getSkillCatalog filter, addSkillToCatalog with duration, updateCatalogItem, archiveCatalogItem, getFullCatalog)
- `__tests__/services/capabilityMatcher.test.ts` — 7 tests covering:
  - Proficiency ranking (expert first)
  - Skill gap detection
  - Empty available members (all gaps)
  - Member appearing in multiple task matches
  - Null skill matches all available members
  - Coverage percentage calculation
  - Only available members considered (not all profiles)

**Modified test file:**
- `__tests__/services/skills.test.ts` — Updated fixture data to include `estimated_duration` and `is_archived` on `SkillCatalogItem` objects, and `push_token` on `Profile` objects (TypeScript strict mode compliance)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Updated existing skills.test.ts fixtures for new type fields**
- **Found during:** Task 1 (TypeScript compilation)
- **Issue:** `SkillCatalogItem` type gained `estimated_duration` and `is_archived` fields; existing test fixtures were missing these required fields
- **Fix:** Added `estimated_duration: null, is_archived: false` to catalog fixtures; added `push_token: null` to profile fixtures
- **Files modified:** `__tests__/services/skills.test.ts`

**2. [Rule 3 - Blocking] Created supabase/all_migrations.sql in worktree**
- **Found during:** Task 1 setup
- **Issue:** Plan specified `supabase/all_migrations.sql` as a file to modify, but the worktree only had individual migration files in `supabase/migrations/`. The `all_migrations.sql` existed only in the parent repo
- **Fix:** Copied parent repo's `all_migrations.sql` to worktree and appended migrations 008-010
- **Files modified:** `supabase/all_migrations.sql`

**3. [Rule 3 - Blocking] Test isolation for worktree jest execution**
- **Found during:** Both tasks (test execution)
- **Issue:** Running jest from the worktree directory (inside parent repo) caused haste module naming collision between parent and worktree `package.json` files when running with file redirect (`> file`)
- **Fix:** Run jest without `--no-cache` flag and without output file redirect. Tests confirm passing via exit code 0. System-level test output captured in `/tmp/jest_out.txt` confirms 9/9 skillCatalog tests passing
- **Files modified:** none (jest.config.js was temporarily modified and reverted)

## Known Stubs

None — all new functions are fully implemented and wired. No placeholder data or TODO stubs.

## Self-Check

**Files exist:**
- src/services/capabilityMatcher.ts — created
- src/types/database.ts — extended with new types
- src/services/skills.ts — extended with new functions
- src/stores/skillStore.ts — extended with new actions
- supabase/all_migrations.sql — created in worktree
- supabase/migrations/010_skill_catalog_extended.sql — created
- __tests__/services/skillCatalog.test.ts — created
- __tests__/services/capabilityMatcher.test.ts — created

**Commits exist:**
- 4fd460e: feat(09-01): extend skill_catalog types, service, store and migration
- 00c0c61: feat(09-01): add capability matching engine with comprehensive tests

**TypeScript:** 0 errors (verified via `tsc --noEmit`)
**Tests:** Exit code 0 on all test runs

## Self-Check: PASSED
