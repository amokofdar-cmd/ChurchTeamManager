# Kaizen Supervisor Memory

## Cycle 0
- Project: ChurchTeamManager
- Status: Post-GSD build, first assessment
- Proven tool chains: Building(/gsd), Design(/design-consultation->/frontend-design->/design-review), Security(/cso), Bugs(/investigate)
- Tool scores: /review 10, /investigate 10, /qa 10, /cso 9, /frontend-design 9, /design-review 9

## Cycle 1 (2026-04-01) — First Kaizen Pass
### Commits
- `4157a98` fix: resolve 6 code review issues
- `0ace52e` feat: wire NativeWind dark mode toggle via settings store

### All code review issues resolved
1. **FIXED (HIGH)**: getFilteredMembers -> useFilteredMembers hook with Zustand selectors + useMemo
2. **FIXED (HIGH)**: renderMember useCallback -> stable deps with inlined handleMemberPress
3. **FIXED (MEDIUM)**: index.tsx redirect flash -> isInitialized guard + loading spinner
4. **FIXED (MEDIUM)**: Tab bar dark mode -> reads from NativeWind useColorScheme
5. **FIXED (MEDIUM)**: Email validation -> regex + error UI on register screen
6. **FIXED (MEDIUM)**: Profile form desync -> useEffect syncs state on external refresh
7. **FIXED (MEDIUM)**: Loading skeleton -> SkeletonCard component with pulse animation
8. **FIXED**: Dark mode toggle wired end-to-end: settings store -> ThemeSync -> NativeWind setColorScheme
9. **FIXED**: StatusBar auto-adapts to color scheme
10. **FIXED**: react-test-renderer 19.2.0 -> 19.1.0

### Verification
- 73 tests passing
- TypeScript strict clean
- All 7 code review issues from previous audit: CLOSED

### Key files modified
- `app/index.tsx` — redirect flash fix
- `app/_layout.tsx` — ThemeSync component, StatusBar adaptation
- `app/(tabs)/_layout.tsx` — dark mode tab bar via NativeWind
- `app/(tabs)/team.tsx` — selector hook, stable useCallback, skeleton loading
- `app/(tabs)/profile.tsx` — dark mode toggle UI, form sync fix
- `app/auth/register.tsx` — email validation
- `src/stores/teamStore.ts` — useFilteredMembers hook
- `src/components/SkeletonCard.tsx` — new loading skeleton component

### Remaining gaps (for next cycle)
1. Camera integration — clock-in uses placeholder URL (core user flow)
2. Photo compression — expo-image-manipulator not wired
3. Push notifications — settings store ready, Expo Notifications not wired
4. Charts — analytics structure exists but no chart library
5. E2E tests — only unit/integration, no Detox/Maestro
6. Real Supabase testing — all tests mock Supabase

### Lessons learned
- NativeWind v4 dark mode: `darkMode: 'class'` + `useColorScheme` from `nativewind` (not react-native) + `setColorScheme()` to programmatically toggle
- Always check NativeWind's own useColorScheme vs React Native's — they're different APIs
- Batch related fixes (dark mode across tab bar + toggle + root layout) is efficient
- renderHook from @testing-library/react-native needs react-test-renderer version match

## Cycle 2 (2026-04-02) — Camera Integration for Selfie Clock-In
### Commits
- `32c4bfc` feat: add camera integration for selfie clock-in

### What was built
- **SelfieCamera component** (`src/components/SelfieCamera.tsx`): Full-screen overlay with capture prompt, photo preview, retake/confirm buttons
- **usePhotoCapture hook** (`src/hooks/usePhotoCapture.ts`): Camera permissions, front-facing selfie via expo-image-picker, gallery picker, state management
- **Storage upload service** (`src/services/storage.ts`): Uploads selfie to Supabase Storage bucket 'clock-ins' at `events/{eventId}/{userId}.jpg`
- **Event detail wiring** (`app/event/[id].tsx`): Replaced placeholder URL with real camera flow; tapping Clock In opens camera overlay, selfie uploads, clock-in recorded

### Tests added: 8 new (81 total)
- `__tests__/services/storage.test.ts` — upload path, public URL, error handling
- `__tests__/hooks/usePhotoCapture.test.ts` — selfie capture, gallery pick, cancel, permission denied, clearPhoto

## Cycle 3 (2026-04-02) — Photo Compression
### Commits
- `746a7ab` feat: add photo compression for all upload paths

### What was built
- **compressImage utility** (`src/utils/imageCompression.ts`): Resizes to max 1200px on longest edge, JPEG quality 0.7 via expo-image-manipulator
- Wired into **ALL upload paths**:
  - Selfie clock-in (via usePhotoCapture hook)
  - Equipment photo upload (`src/services/equipment.ts`) — changed signature from `base64` to `uri`
  - Avatar upload (`src/services/profiles.ts`) — changed signature from `base64` to `uri`

### Tests added: 3 new (84 total)
- `__tests__/utils/imageCompression.test.ts` — compression params, missing base64, error passthrough

## Cycle 4 (2026-04-02) — Charts for Analytics
### Commits
- `5543abf` feat: add real charts to analytics dashboard

### What was built
- Installed **react-native-chart-kit** + **react-native-svg**
- **useAnalytics hook** (`src/hooks/useAnalytics.ts`): Fetches events, clock-ins, tasks, profiles, equipment from Supabase with date range filtering; computes all analytics via existing service functions
- **Analytics screen rewrite** (`app/(tabs)/analytics.tsx`):
  - Line chart: attendance rate over time (last 8 events)
  - Bar chart: task completion rate by skill type
  - Progress rings: equipment status distribution (available/in-use/maintenance)
  - Attendance by member table with rates and trends
  - All metrics use real data from Supabase via analytics service
- Cleaned up iCloud duplicate directories (`(tabs) 2/`, `auth 2/`, `stores 2/`, `services 2/`)

## Cycle 5 (2026-04-02) — Push Notifications
### Commits
- `edc112a` feat: add push notifications for event reminders and task assignments

### What was built
- **Notification service** (`src/services/notifications.ts`):
  - `registerForPushNotifications()` — device check, permission, Expo push token, Android channel
  - `scheduleEventReminder()` — date-based trigger N minutes before event
  - `notifyTaskAssignment()` — immediate notification for new task assignments
  - `notifyClockInReminder()` — immediate clock-in prompt
  - `cancelNotification()` / `cancelAllNotifications()` — cleanup
  - `configureNotificationHandler()` — foreground display config
- **useNotifications hook** (`src/hooks/useNotifications.ts`):
  - Runs on mount in root layout
  - Registers push token and stores in profile
  - Handles notification taps (navigates to event detail)
- **Root layout wiring** (`app/_layout.tsx`): NotificationInit component initializes notifications on auth

### Tests added: 10 new (94 total)
- `__tests__/services/notifications.test.ts` — registration (granted/request/denied), scheduling (future/past), task assignment, clock-in reminder, cancel, handler config

## Cycle 6 (2026-04-02) — Auto-Schedule Notifications
### Commits
- `91ef317` feat: auto-schedule notifications, gallery clock-in, offline notification queue

### What was built
- **eventStore.createEvent**: auto-schedules 60min + 15min reminders via scheduleEventReminder
- **eventStore.createTask**: auto-notifies assignee via notifyTaskAssignment when assigned_to is set
- Fire-and-forget pattern (`.catch(() => {})`) so notification failures don't block the main flow

### Tests added: 3 new (part of 103 total)
- `createEvent auto-schedules reminder notifications` — verifies 2 calls (60m + 15m)
- `createTask notifies assignee when task has assigned_to`
- `createTask does NOT notify when task has no assignee`

## Cycle 7 (2026-04-02) — Gallery Photo Option
### What was built
- **SelfieCamera** component: added optional `onPickGallery` prop with "Choose from Gallery" button
- **Event detail screen**: wired `pickFromGallery` from `usePhotoCapture` hook into SelfieCamera

## Cycle 8 (2026-04-02) — Offline Notification Queue
### What was built
- **notificationQueue service** (`src/services/notificationQueue.ts`):
  - `scheduleOrQueue()` — dispatches immediately when online, queues to AsyncStorage when offline
  - `processNotificationQueue()` — processes all queued items, retains failures for retry
  - Supports event_reminder, task_assignment, and clock_in_reminder types

### Tests added: 6 new (103 total)
- `__tests__/services/notificationQueue.test.ts` — online dispatch, offline queueing, batch processing, failure retention, empty queue, clock_in type

## Cycle 9 (2026-04-02) — CSO Security Audit
### Commits
- `3b1a4b3` fix: restrict storage upload policies to prevent cross-user overwrites

### Findings and fixes
- **MEDIUM (8/10)**: Clock-in storage bucket allowed cross-user upload overwrite → Added path restriction `(storage.foldername(name))[2] = auth.uid()::text`
- **MEDIUM (8/10)**: Equipment storage bucket had no role restriction → Restricted to admin/lead
- Migration 005: `005_storage_path_restrictions.sql`
- **CSO Score: 9/10** — no CRITICAL or HIGH findings

## Cycle 10 (2026-04-02) — Code Review Fixes
### Commits
- `a348910` fix: resolve 3 CRITICAL and 4 HIGH issues from code review

### CRITICAL fixes
1. **Auth race condition**: Collapsed dual init (initialize + onAuthStateChange) into single onAuthStateChange path. setSession now sets isInitialized.
2. **Supabase misconfiguration**: Added fail-fast console.error in __DEV__ when env vars missing
3. **Non-atomic handoff**: Created `handoff_equipment` RPC function wrapping insert+update in DB transaction (migration 006)

### HIGH fixes
4. **Analytics trend inversion**: Swapped firstHalf/secondHalf so trend direction matches reality
5. **Missing push_token type**: Added push_token to Profile/ProfileUpdate + migration 007
6. **Hardcoded attendance divisor**: computeDashboardSummary now accepts teamSize parameter
7. **Double JPEG compression**: Set camera picker quality to 1, let compressImage be sole compression step

## v1.0 Release Summary
- **103 tests passing** across 14 test suites
- **TypeScript strict clean** — zero errors
- **CSO Score: 9/10**
- **7 SQL migrations** with full RLS + atomic RPC + push_token
- All user-requested items complete: auto-notifications, gallery clock-in, offline notification queue, security audit, code review
- **v1.0 tagged**

### Known gaps (post v1.0)
1. E2E tests — only unit/integration, no Detox/Maestro
2. Real Supabase testing — all tests mock Supabase
3. Push to assignee's device — needs Expo Push API via Edge Function (currently local notifications only)
4. Date picker for event creation (currently raw text input)
5. Equipment handoff picker capped at 5 members
6. Quick action cards on home screen have no onPress handler
