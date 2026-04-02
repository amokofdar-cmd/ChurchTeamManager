# ChurchTeamManager

## Vision
Replace WhatsApp group coordination for church setup/media teams with a purpose-built mobile app that tracks equipment, manages events, verifies attendance, assigns tasks, maps skills, handles failover, and proves with data whether you need more people.

## Problem Statement
Church setup and media teams currently coordinate via WhatsApp groups. This leads to:
- No accountability for who has equipment or when it was last seen
- No proof of attendance — "I was there" with no verification
- Task assignments lost in chat scrollback
- No visibility into who knows what skills
- When key people don't show up, scrambling to find coverage
- Decisions about team size based on feeling, not data
- No process documentation — tribal knowledge only

## Target Users
- Church setup/media team (~10 people currently, must scale to any size)
- Team leads who need to coordinate setup before services
- Church administrators who need visibility into team performance
- New team members who need to know what to do

## Core Value Proposition
1. **Equipment accountability** — Every piece of gear tracked with photos and full handoff chain
2. **Verified attendance** — Selfie clock-in with timestamp proves who was there
3. **Structured task flow** — Per-event checklists with assignment, completion, and proof
4. **Skill-based resilience** — When someone doesn't show, instantly see who else can cover
5. **Data-driven decisions** — Replace "I think" with "the data shows"

## Tech Stack
- React Native + Expo SDK 52+
- Expo Router v4 (file-based routing)
- NativeWind v4 (Tailwind CSS)
- Supabase (PostgreSQL + Auth + Storage + Realtime)
- Zustand (state management)
- React Native Reanimated 3 (animations)

## Success Metrics
- Team can coordinate an entire Sunday service setup without WhatsApp
- Every piece of equipment has a traceable custody chain
- Attendance data available within 1 minute of service start
- Task completion time data available for every event
- Single points of failure (skills held by only one person) are flagged automatically

## Constraints
- Must work on both iOS and Android
- Must work in low-light environments (dark mode essential)
- Must be usable one-handed while holding equipment
- No GPS tracking — selfie-only attendance verification
- Must handle any team size (not hardcoded to current 10)
- Must work with intermittent connectivity (offline queueing)

## Stakeholders
- Setup/media team members (daily users)
- Team leads (power users — task management, scheduling)
- Church administration (analytics consumers)

## Timeline
7 phases from auth to full audit. See ROADMAP.md for details.
