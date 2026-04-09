---
phase: 14-user-feedback-fixes
plan: 01
status: complete
commit: 5678ed4
---

## Summary

Migrated proficiency model from beginner/intermediate/expert to can_do/can_help/cant_do across entire codebase.

## Changes Made

- **src/types/database.ts**: Updated Proficiency type to 'can_do' | 'can_help' | 'cant_do'
- **src/services/skills.ts**: Updated proficiency ranking for new model
- **src/services/assignmentEngine.ts**: Updated scoring — prioritizes can_do, excludes cant_do
- **src/services/capabilityMatcher.ts**: Updated proficiency scoring for new model
- **src/services/nextTaskSuggestion.ts**: Updated proficiency ranking
- **src/components/TaskCapabilityPicker.tsx**: Updated UI labels and colors
- **Tests**: All 39 old proficiency references migrated across 8 test files

## Verification

- All 207 tests passing
- Committed as 5678ed4
