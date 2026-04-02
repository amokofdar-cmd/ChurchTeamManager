# Research — ChurchTeamManager

Research conducted during project SEED incubation on 2026-04-01.

## Tech Stack Documentation (Context7 MCP)
- `expo-sdk52-router-nativewind.md` — Expo SDK 52+, Router v4, NativeWind v4, Camera, Image Picker
- `supabase-js-v2.md` — Auth, Database, Storage, Realtime for React Native
- `zustand-reanimated.md` — State management + animation library patterns

## UX & Competitor Research (Web)
- `competitor-analysis.md` — Planning Center, Tithe.ly, Breeze church management apps
- `inventory-ux-patterns.md` — Mobile equipment/asset tracking UX
- `attendance-ux-patterns.md` — Clock-in/attendance verification UX
- `dashboard-analytics-patterns.md` — Mobile dashboard and chart patterns
- `photo-upload-patterns.md` — Camera capture, compression, upload flows

## Key Takeaways
1. **Supabase RN gotchas**: `detectSessionInUrl: false`, URL polyfill, AppState token refresh
2. **NativeWind v4**: Requires metro config wrapper + global.css import
3. **Reanimated plugin**: Must be LAST in babel plugins
4. **Photo flow**: Compress to 0.7 quality, max 1200px, optimistic UI with background upload
5. **Dashboard**: Card-based, progressive disclosure, sparklines for inline trends
6. **Church apps gap**: No existing app combines inventory + attendance + skills + failover
