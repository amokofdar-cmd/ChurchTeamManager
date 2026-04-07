# Deferred Items — Phase 09

## Pre-existing TypeScript Errors (Out of Scope)

These errors existed before Phase 09 Plan 01 began. They are NOT caused by plan changes.

### 1. Missing `push_token` in Profile fixtures

**Files:**
- `__tests__/services/analytics.test.ts` (lines 5-6)
- `__tests__/stores/teamStore.test.ts` (lines 18-20)

**Error:** `TS2741: Property 'push_token' is missing in type {...} but required in type 'Profile'`

**Cause:** `push_token` was added to `Profile` type in Phase 8, but these test fixtures were not updated.

**Fix:** Add `push_token: null` to all Profile fixtures in these test files.

**Risk:** Low. Simple fixture update, no logic change.

### 2. `useNotifications.ts` API errors

**File:** `src/hooks/useNotifications.ts` (lines 38, 73, 74, 78, 79)

**Errors:**
- `TS2551: Property 'catch' does not exist on type 'PostgrestFilterBuilder'`
- `TS2339: Property 'removeNotificationSubscription' does not exist`

**Cause:** expo-notifications API changed between versions. `removeNotificationSubscription` was renamed/removed.

**Risk:** Medium. Requires checking current expo-notifications API.

### 3. `profiles.ts` expo-file-system API error

**File:** `src/services/profiles.ts` (line 76)

**Error:** `TS2339: Property 'EncodingType' does not exist on type 'typeof expo-file-system'`

**Cause:** expo-file-system API changed. `EncodingType` may have moved or been renamed.

**Risk:** Low-Medium. Need to check current expo-file-system API.
