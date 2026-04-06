---
phase: 08-ui-bug-fixes
plan: "02"
subsystem: profile-upload, auth
tags: [bug-fix, avatar, google-auth, expo-go, file-system]
dependency_graph:
  requires: []
  provides: [avatar-upload-pipeline, expo-go-google-detection]
  affects: [app/(tabs)/profile.tsx, app/auth/login.tsx, src/services/profiles.ts]
tech_stack:
  added: [expo-file-system, expo-constants]
  patterns: [base64-fallback, conditional-rendering, environment-detection]
key_files:
  created: []
  modified:
    - src/services/profiles.ts
    - app/(tabs)/profile.tsx
    - app/auth/login.tsx
decisions:
  - "Use Constants.appOwnership === 'expo' as the Expo Go detection strategy (most reliable for SDK 52+)"
  - "Add FileSystem.readAsStringAsync fallback in uploadAvatar for resilience even though compressImage throws on missing base64"
metrics:
  duration: "25 minutes"
  completed: "2026-04-06T22:25:35Z"
  tasks_completed: 2
  files_modified: 3
  commits: 2
---

# Phase 8 Plan 02: Profile Photo Picker & Google Sign-In Fix Summary

**One-liner:** Robust avatar upload with expo-file-system base64 fallback and Expo Go-aware Google Sign-In button that shows a disabled informational state instead of crashing.

## What Was Built

### Task 1: Profile Photo Picker Upload Pipeline Fix

Fixed `src/services/profiles.ts uploadAvatar` to add a defensive base64 fallback via `expo-file-system`. Although `compressImage` already throws on missing base64, the fallback ensures the upload pipeline can recover via `FileSystem.readAsStringAsync` if compression returns an empty string rather than throwing.

Improved error messaging in `app/(tabs)/profile.tsx doAvatarUpload` — instead of the silent generic "Failed to upload photo. Please try again." the actual error message is now surfaced to the user via `Alert.alert('Upload Failed', message)`.

### Task 2: Conditional Google Sign-In for Expo Go

Added `expo-constants` import and `Constants.appOwnership === 'expo'` detection to `app/auth/login.tsx`. The Google Sign-In section now conditionally renders:
- **In Expo Go** (`appOwnership === 'expo'`): Disabled View with "Google Sign-In available in production build" message (grayed out, not pressable)
- **In dev/production builds**: Full functioning `Pressable` button with Google branding

The `handleGoogleSignIn` function and `signInWithGoogle` store method remain untouched — they are only reachable in non-Expo-Go environments.

## Commits

| Task | Commit | Message |
|------|--------|---------|
| 1 | `8aefaa0` | fix(08-02): fix avatar upload pipeline with base64 fallback and better errors |
| 2 | `b379812` | fix(08-02): conditionally hide Google Sign-In in Expo Go environment |

## Deviations from Plan

None - plan executed exactly as written.

The `compressImage` utility was already throwing on missing base64 (lines 26-28 of `src/utils/imageCompression.ts`), which means Issue A from the plan was partially already handled. The FileSystem fallback was added as additional defensive resilience per plan instructions.

## Key Decisions

1. **`Constants.appOwnership === 'expo'`** chosen over `Constants.executionEnvironment` check — `appOwnership` is the canonical SDK 52+ way to detect Expo Go and avoids the confusing `storeClient` value confusion mentioned in the plan.

2. **Informational disabled state** (not hidden) — the disabled View with explanatory text is better UX than hiding the button entirely. Users understand why the option is unavailable.

## Known Stubs

None — all changes are fully wired and functional.

## Self-Check: PASSED

- `8aefaa0` commit exists in git log
- `b379812` commit exists in git log
- `src/services/profiles.ts` contains `FileSystem` import and `base64Data` fallback
- `app/(tabs)/profile.tsx` contains `Upload Failed` error alert
- `app/auth/login.tsx` contains `isExpoGo`, `appOwnership`, `production build` message, and `handleGoogleSignIn`
