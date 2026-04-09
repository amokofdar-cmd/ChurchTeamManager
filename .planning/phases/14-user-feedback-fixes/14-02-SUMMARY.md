---
phase: 14-user-feedback-fixes
plan: 02
status: complete
---

## Summary

Rewrote the event creation form to replace text inputs for date/time with
native scrollable pickers, and switched task/equipment selection from
pre-loaded lists to an empty-by-default add-from-modal pattern with a
clean sticky header.

## Changes Made

- **`app/event/new.tsx`** — full rewrite (~489 lines)
  - Removed `dateStr` / `timeStr` / `clockInTimeStr` string states.
  - Added `eventDate: Date`, `eventTime: Date`, `clockInTime: Date | null`.
  - Added `showDatePicker` / `showTimePicker` / `showClockInPicker`
    visibility state; renders `DateTimePicker` inline on iOS and as a
    dismiss-on-change dialog on Android.
  - `handleSave` combines `eventDate` + `eventTime` into a single ISO
    string for `starts_at`, and composes `clock_in_time` the same way
    when set.
  - Task list starts empty; a "+ Add Tasks" button opens a Modal with
    the master task catalog grouped by category. Selected tasks show as
    chips with X to remove and an inline notes field.
  - Equipment list starts empty; a "+ Add Equipment" button opens a
    Modal with the inventory. Selected items show as chips with X.
  - Replaced the inline ScrollView title with a sticky header: back
    arrow + "Create Event" title, proper 44px+ touch target, dark-mode
    aware via `useColorScheme()`.

- **`package.json`** — adds
  `@react-native-community/datetimepicker@8.4.4`.
- **`package-lock.json`** — regenerated after clean reinstall.
- **`app.json`** — registers the datetimepicker as an Expo plugin.

## Verification

- `npx tsc --noEmit` → exit 0 (TypeScript clean)
- `npm test` → 27 suites / 207 tests passing
- Constraints honored: no `npx expo install --fix`; no top-level import
  of `expo-auth-session`.

## Notes

The executor subagent that originally started this plan disconnected
mid-session (API error) before committing. The file-level work it
produced was preserved in the working tree through the subsequent git
recovery and is what's committed here. No re-execution was needed.
