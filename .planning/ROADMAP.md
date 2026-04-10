# Roadmap — ChurchTeamManager

## Milestone: v1.0 — Full Team Coordination App

### Phase 1: Authentication + Team Management
**Goal**: Users can register, log in, manage profiles, and see team directory with role-based access.

**Requirements**: R1.1, R1.2, R1.3, R1.4, R1.5

**Deliverables**:
- Expo project scaffolded with Router v4, NativeWind v4, Supabase client
- Auth screens: login, register, forgot password
- Profile screen with photo upload
- Team directory with search
- Role-based navigation (admin sees management options)
- Onboarding flow for new users
- Supabase tables: profiles (with RLS)
- Full test coverage for auth flows

**Success Criteria**:
- [ ] User can register, log in, log out, reset password
- [ ] Profile photo uploads and displays
- [ ] Team directory shows all active members
- [ ] Admin can change roles, deactivate members
- [ ] RLS prevents unauthorized access
- [ ] /review score >= 9/10
- [ ] /cso score >= 9/10

**Dependencies**: None (foundation phase)

---

### Phase 2: Equipment Inventory
**Goal**: Track every piece of equipment with photos, status, current holder, and full handoff history.

**Requirements**: R2.1, R2.2, R2.3, R2.4, R2.5

**Deliverables**:
- Equipment list with search and filters
- Equipment detail screen with photo, status, holder
- Add/edit equipment form with camera capture
- Handoff flow: select recipient, optional notes/photo
- Handoff history timeline per equipment item
- Supabase tables: equipment, equipment_handoffs (with RLS)
- Full test coverage

**Success Criteria**:
- [ ] Equipment CRUD works for admins
- [ ] Photo capture and upload works
- [ ] Handoff records from/to with timestamp
- [ ] Full handoff history viewable
- [ ] Search and filters work correctly
- [ ] /review score >= 9/10
- [ ] /design-review score >= 9/10

**Dependencies**: Phase 1 (auth, profiles)

---

### Phase 3: Events + Clock-In + Tasks
**Goal**: Create events, clock in with selfie, manage task checklists with assignment and completion tracking.

**Requirements**: R3.1, R3.2, R3.3, R3.4, R3.5, R3.6, R3.7

**Deliverables**:
- Event list (timeline view)
- Event creation with template support
- Event detail screen with attendance + tasks
- Selfie clock-in with camera
- Realtime "who's here" attendance tracker
- Task list with assignment, status, dependencies
- Task completion with optional photo proof
- Admin override (complete on behalf) with audit trail
- Supabase tables: events, event_templates, clock_ins, tasks (with RLS + realtime)
- Full test coverage

**Success Criteria**:
- [ ] Events created and visible to all
- [ ] Templates auto-populate tasks
- [ ] Selfie clock-in captures and stores photo
- [ ] Realtime attendance updates within 3 seconds
- [ ] Tasks assignable with dependency ordering
- [ ] Admin can complete on behalf with audit trail
- [ ] /review score >= 9/10
- [ ] /qa score >= 9/10

**Dependencies**: Phase 1 (auth), Phase 2 (equipment context)

---

### Phase 4: Skills + Failover
**Goal**: Map team skills, detect single points of failure, and provide automated failover suggestions when key people are absent.

**Requirements**: R4.1, R4.2, R4.3, R4.4, R4.5

**Deliverables**:
- Skill catalog management
- Member skill profile editor
- Skill-based team search
- Failover detection engine
- Failover UI: missing person -> skill gap -> available replacements
- SPOF detection and cross-training recommendations
- Supabase tables: skills, skill_catalog (with RLS)
- Full test coverage

**Success Criteria**:
- [ ] Members can manage their skills
- [ ] Admins can verify skills
- [ ] Failover triggers when assigned person absent
- [ ] Replacement suggestions ranked by proficiency
- [ ] SPOFs detected and flagged
- [ ] Cross-training recommendations generated
- [ ] /review score >= 9/10

**Dependencies**: Phase 1 (profiles), Phase 3 (events, tasks, clock-in)

---

### Phase 5: Analytics
**Goal**: Data-driven insights — attendance trends, task performance, team capacity analysis, equipment utilization.

**Requirements**: R5.1, R5.2, R5.3, R5.4, R5.5

**Deliverables**:
- Analytics dashboard with summary cards
- Attendance analytics: rates, punctuality, trends
- Task analytics: completion times, accuracy of estimates
- Team capacity metric: "do we need more people?"
- Equipment utilization analytics
- Date range filtering
- Charts: line charts for trends, bar charts for comparisons
- Full test coverage

**Success Criteria**:
- [ ] Dashboard loads with accurate summary data
- [ ] Attendance rates calculated correctly
- [ ] Task time comparisons (estimated vs actual) shown
- [ ] Team capacity recommendation generates with evidence
- [ ] All charts render correctly on mobile
- [ ] Date filtering works across all analytics
- [ ] /review score >= 9/10
- [ ] /design-review score >= 9/10

**Dependencies**: Phase 3 (events, tasks, clock-in data), Phase 4 (skills data)

---

### Phase 6: Polish + Process + Notifications
**Goal**: Push notifications, task dependency visualization, offline support, dark mode, and onboarding improvements.

**Requirements**: R6.1, R6.2, R6.3, R6.4, R6.5, R6.6

**Deliverables**:
- Push notification system with Expo Notifications
- Notification preferences screen
- Task dependency visualization
- Offline data caching and write queue
- Full dark mode theme
- Enhanced onboarding with interactive tutorial
- Settings screen
- Full test coverage

**Success Criteria**:
- [ ] Push notifications fire correctly for all trigger types
- [ ] Users can configure notification preferences
- [ ] Task dependencies visualized
- [ ] App functions offline with sync on reconnect
- [ ] Dark mode passes contrast checks on all screens
- [ ] Onboarding guides new users effectively
- [ ] /review score >= 9/10
- [ ] /qa score >= 9/10
- [ ] /cso score >= 9/10

**Dependencies**: All previous phases

---

### Phase 7: Full Audit + Retrospective
**Goal**: Security audit, performance audit, accessibility audit, end-to-end journey testing, documentation, and project retrospective.

**Requirements**: R7.1, R7.2, R7.3, R7.4, R7.5, R7.6

**Deliverables**:
- Security audit report (/cso >= 9/10)
- Performance audit report (cold start < 3s, transitions < 300ms)
- Accessibility audit report (WCAG AA compliance)
- E2E test suite covering full user journey
- README, contributing guide, API docs, user guide
- Retrospective report with lessons learned

**Success Criteria**:
- [ ] All security tests pass, no critical vulnerabilities
- [ ] Performance metrics within targets
- [ ] Accessibility scan clean
- [ ] E2E journey completes without errors
- [ ] New developer can set up from README
- [ ] Retrospective documents actionable insights
- [ ] /cso score >= 9/10
- [ ] /review score >= 9/10

**Dependencies**: All phases complete

---

## v1.0 Phase Summary

| # | Phase | Requirements | Key Deliverable |
|---|-------|-------------|-----------------|
| 1 | Auth + Team | R1.1-R1.5 | Login, profiles, team directory |
| 2 | Equipment | R2.1-R2.5 | Inventory with photos + handoff tracking |
| 3 | Events + Clock-In + Tasks | R3.1-R3.7 | Event timeline, selfie attendance, task management |
| 4 | Skills + Failover | R4.1-R4.5 | Skill database, failover suggestions, SPOF detection |
| 5 | Analytics | R5.1-R5.5 | Dashboard with attendance/task/capacity metrics |
| 6 | Polish | R6.1-R6.6 | Notifications, offline, dark mode, process ordering |
| 7 | Audit + Retro | R7.1-R7.6 | Security/performance/a11y audits, documentation |

---
---

## Milestone: v2.0 — Event Flow Overhaul

**Critical concept:** Tasks and skills are THE SAME THING. A team member's "skills" = "tasks they can do." Their profile lists which tasks they're capable of. When an event is created with required tasks, the app matches event tasks against team members' task capabilities.

### Phase 8: UI Bug Fixes
**Goal**: Fix all known UI bugs before building new features — keyboard handling, signup UX, photo picker, admin flow, Google Sign-In.

**Requirements**: R8.1, R8.2, R8.3, R8.4, R8.5

**Deliverables**:
- KeyboardAvoidingView + ScrollView wrapping on ALL screens (not just register)
- Sign-up button loading state + "Check your email to confirm" success message
- Profile photo picker working — tap to change avatar via camera or gallery
- Auto-admin trigger for first user + admin invite flow for subsequent admins
- Google Sign-In button hidden in Expo Go or shows clear "not available" message

**Success Criteria**:
- [ ] Keyboard never blocks any button or link on any screen
- [ ] Sign-up button shows spinner, disables on press, shows confirmation on success
- [ ] Profile photo picker opens camera/gallery and uploads successfully
- [ ] First registered user auto-promoted to admin role
- [ ] Google Sign-In gracefully handled in Expo Go (hidden or clear message)
- [ ] All existing 103 tests still pass

**Dependencies**: None (bug fixes on existing code)

**Plans:** 3/3 plans executed

Plans:
- [x] 08-01-PLAN.md -- KeyboardAvoidingView on all input screens + verify sign-up flow
- [x] 08-02-PLAN.md -- Profile photo picker fix + Google Sign-In Expo Go handling
- [x] 08-03-PLAN.md -- Admin auto-promotion verification + invite flow
---

### Phase 9: Task System Rework
**Goal**: Unify tasks and skills into a single concept — "tasks you can do" = your capabilities. Create admin-managed master task list that drives both profiles and event task selection.

**Requirements**: R9.1, R9.2, R9.3, R9.4

**Deliverables**:
- Master task list CRUD (admin creates/edits reusable tasks with description + estimated duration)
- Rename skill_catalog → task_catalog conceptually (or alias), keep DB compatible
- Profile "My Tasks/Skills" section where members select tasks they can do from master list
- Admin can edit anyone's task capabilities
- Task matching: event tasks matched against member capabilities for assignment suggestions

**Success Criteria**:
- [ ] Admin can create, edit, delete master tasks with description and estimated duration
- [ ] Members can select which master tasks they can do from their profile
- [ ] Admin can edit any member's task capabilities
- [ ] Existing skill/failover logic still works with unified model
- [ ] Tests cover master task CRUD and profile capability management

**Dependencies**: Phase 8 (UI bugs fixed first)

**Plans:** 2 plans

Plans:
- [x] 09-01-PLAN.md -- Data layer: migration, types, service CRUD, capability matching engine
- [x] 09-02-PLAN.md -- UI: Master Tasks screen, Profile My Tasks, admin capability management
---

### Phase 10: Event Creation + RSVP
**Goal**: Enhanced event creation with clock-in time, task selection from master list, equipment, and notes. Full RSVP system with attending/late/absent responses and admin approval for late requests.

**Requirements**: R10.1, R10.2, R10.3, R10.4

**Deliverables**:
- Enhanced event creation form: name, date/time, clock-in time, tasks from master list, equipment needed, notes per task
- RSVP system: "Attending" / "Late" + proposed arrival / "Absent" + reason
- Admin approval/denial flow for late requests
- Event detail shows RSVP status for all team members
- Notifications: new event created, late request approved/denied

**Success Criteria**:
- [ ] Event creation includes clock-in time, task selection, equipment, notes
- [ ] Team members can RSVP with attending/late/absent
- [ ] Late RSVPs include proposed arrival time and require admin approval
- [ ] Admin can approve/deny late requests from event detail screen
- [ ] Event detail shows all RSVPs with status
- [ ] Tests cover event creation, RSVP submission, admin approval flow

**Dependencies**: Phase 9 (master task list exists for event task selection)

**Plans:** 3/3 plans complete

Plans:
- [x] 10-01-PLAN.md -- DB migration + types + service for clock_in_time, event_tasks, event_equipment
- [x] 10-02-PLAN.md -- Enhanced event creation form UI with all new fields
- [x] 10-03-PLAN.md -- RSVP UI, admin late approval, event notifications
---

### Phase 11: Clock-In + Smart Task Assignment
**Goal**: Enhanced clock-in flow with late detection, smart task assignment suggestions based on who showed up and their capabilities, parallel/sequential task ordering.

**Requirements**: R11.1, R11.2, R11.3, R11.4, R11.5

**Deliverables**:
- Enhanced clock-in: late without prior approval = marked "unapproved late"
- Notification to everyone when each person clocks in
- Smart task assignment engine: suggests assignments based on attendance + capabilities
- Admin can override/adjust suggestions
- Multi-person task assignment (multiple people on one task)
- Sequential reassignment (one person across multiple tasks)
- Task ordering: admin marks tasks as parallel or sequential
- App respects ordering when suggesting assignments

**Success Criteria**:
- [ ] Unapproved late clock-ins flagged distinctly from approved late
- [ ] Clock-in triggers notification to all team members
- [ ] Assignment engine suggests tasks based on attendance + capabilities
- [ ] Multiple people can be assigned to one task
- [ ] One person can be assigned to multiple sequential tasks
- [ ] Parallel/sequential ordering respected in suggestions
- [ ] Admin can override all suggestions
- [ ] Tests cover assignment engine, multi-assignment, ordering logic

**Dependencies**: Phase 10 (events have tasks + RSVPs, clock-in time defined)

---

### Phase 12: Live Event Tracking + Notifications
**Goal**: Real-time event tracking with task start/complete, next-task suggestions, late joiner tracking, and comprehensive notification system.

**Requirements**: R12.1, R12.2, R12.3, R12.4, R12.5

**Deliverables**:
- "Start Task" button → notification to whole team, tracks start time
- "Complete Task" → notification to team, tracks end time, suggests next task based on capabilities
- Late joiner: if someone clocks in late and joins in-progress task → notification
- Skill gap warning: not enough people with capability X for this event
- Full notification system: clock-in, task started, task completed, assigned/reassigned, late request approved/denied, new event, skill gap warning
- All notifications go to everyone (not just admin)

**Success Criteria**:
- [ ] Start task records start time, sends notification
- [ ] Complete task records end time, sends notification, suggests next task
- [ ] Late joiner notification fires when joining in-progress task
- [ ] Skill gap warning fires when event has uncoverable tasks
- [ ] All 7 notification types implemented and fire correctly
- [ ] Tests cover task lifecycle, notifications, next-task suggestion

**Plans:** 3/3 plans complete

Plans:
- [x] 12-01-PLAN.md — Task lifecycle service (start/complete) + next-task suggestion algorithm
- [x] 12-02-PLAN.md — Consolidated team notification service (all 7 types + offline queue)
- [x] 12-03-PLAN.md — UI wiring: Start/Complete buttons, suggestion banner, late joiner, skill gap alert

**Dependencies**: Phase 11 (task assignments exist, ordering defined)

---

### Phase 13: Analytics v2
**Goal**: Collect detailed event performance data and display basic stats — clock-in timing, task duration, who-did-what tracking.

**Requirements**: R13.1, R13.2, R13.3

**Deliverables**:
- Track: clock-in time vs expected time per event
- Track: task duration (start → complete) per task per person
- Track: who did what task at which event
- Basic stats display: average clock-in punctuality, average task duration by task type, per-member task history
- Analytics dashboard updated with v2 metrics

**Success Criteria**:
- [ ] Clock-in punctuality tracked and displayed (expected vs actual)
- [ ] Task duration tracked and displayed per task type
- [ ] Who-did-what history viewable per member and per event
- [ ] Analytics dashboard shows v2 metrics
- [ ] Tests cover data collection and stat calculations

**Plans:** 2/2 plans complete

Plans:
- [x] 13-01-PLAN.md — TDD: v2 analytics types + computation functions (punctuality, duration, who-did-what)
- [x] 13-02-PLAN.md — Hook extension + dashboard UI with charts and history sections

**Dependencies**: Phase 12 (task start/complete times recorded)

---

## v2.0 Phase Summary

| # | Phase | Requirements | Key Deliverable |
|---|-------|-------------|-----------------|
| 8 | UI Bug Fixes | R8.1-R8.5 | KAV fixes, photo picker, admin flow |
| 9 | Task System Rework | R9.1-R9.4 | Unified task/skill model, master task list |
| 10 | Event Creation + RSVP | Complete    | 2026-04-08 |
| 11 | 3/3 | Complete    | 2026-04-08 |
| 12 | 3/3 | Complete    | 2026-04-08 |
| 13 | 2/2 | Complete    | 2026-04-08 |

---
---

## Milestone: v2.1 — User Feedback from Physical Device Testing

### Phase 14: User Feedback Fixes
**Goal**: Address all feedback from physical device testing — home screen redesign, event creation UX, task permission/proficiency model, inventory photos+handoff, mandatory selfie clock-in, team invite flow, analytics access control, and notification improvements.

**Requirements**: R14.1, R14.2, R14.3, R14.4, R14.5, R14.6, R14.7, R14.8

**Deliverables**:
- Home screen redesign: live command center during active events (clock-in feed, task status, notifications), upcoming events view when no active event
- Event creation form: scrollable date/time pickers (not text input), empty task/equipment lists (admin adds per event), clean header
- Task permissions: both admin AND members can create master tasks, only admin creates events. Three proficiency levels: Can Do / Can Help / Can't Do. Auto-assignment prioritizes Can Do first.
- Inventory photos + handoff: equipment photo upload, current holder field, handoff initiation by either party, My Equipment filter, transfer history
- Clock-in with mandatory selfie: no selfie = no clock-in, selfie in live feed, late clock-ins visually distinct
- Team invite flow: email invite, pending/accepted status in directory
- Analytics access control: admin sees all data with person filter, members see only own data
- Notification improvements: selfie in clock-in notification, all 8 notification types working

**Success Criteria**:
- [ ] Home screen shows live command center during active event with clock-in feed
- [ ] Home screen shows upcoming events when no event active
- [ ] Event creation uses scrollable date/time pickers, empty task/equipment lists
- [ ] Members can create master tasks, admin-only for events
- [ ] Three proficiency levels (Can Do / Can Help / Can't Do) functional
- [ ] Equipment photos upload and display, handoff flow works both directions
- [ ] Clock-in requires selfie, selfie appears in live feed
- [ ] Team invite via email works with pending/accepted status
- [ ] Members see only own analytics, admin sees all with person filter
- [ ] All notification types fire correctly
- [ ] Tests pass after all changes

**Dependencies**: v2.0 complete (phases 8-13)

**Constraints**:
- Do NOT run npx expo install --fix
- Do NOT use top-level imports for expo-auth-session
- Run tests after changes
- Commit after each fix

**Plans:** 5 plans

Plans:
- [ ] 14-01-PLAN.md — Data layer: proficiency migration (can_do/can_help/cant_do), member task creation RLS, assignment engine update
- [ ] 14-02-PLAN.md — Event creation form: native date/time pickers, empty task/equipment lists, clean header
- [ ] 14-03-PLAN.md — Home screen redesign: live command center + upcoming events view + selfie clock-in feed
- [ ] 14-04-PLAN.md — Analytics access control, My Equipment filter, team invite tracking
- [ ] 14-05-PLAN.md — Notification improvements: selfie in clock-in notification, all 8 types verified + human checkpoint

### Phase 15: v2.2 Polish and Gaps
**Goal**: Address four polish items from post-Phase-14 on-device testing — equipment photo upload wiring, TaskCapabilityPicker modal height fix, dynamic page headers across Expo Router screens, and completing mandatory selfie clock-in from 14-05 (runtime guard + prominent CTA).

**Requirements**: Polish (no new R-IDs — scoped gap closure)

**Deliverables**:
- Equipment create form requires a photo (camera or gallery), uploads to existing Supabase Storage bucket, displays in cards and detail view
- TaskCapabilityPicker modal opens at 85% screen height with scrollable task list (both call sites: profile + team)
- Dynamic page titles on equipment/[id], equipment/new, event/[id], event/new (no more raw route params like `[id]` or `new`)
- Mandatory selfie clock-in: runtime guard in enhancedClockIn, bypass audit, prominent Clock-In CTA card on event detail

**Success Criteria**:
- [ ] Equipment cannot be created without a photo
- [ ] EquipmentCard and equipment/[id] render uploaded photos (not the default 3D box icon)
- [ ] "My Tasks" modal renders at ≥80% screen height with scrollable list
- [ ] All four route screens show human-readable titles in the header
- [ ] enhancedClockIn rejects empty selfieUrl at runtime
- [ ] No bypass code path for clock_ins inserts
- [ ] Event detail shows a prominent Clock-In CTA card when not yet clocked in
- [ ] Tests pass after all changes

**Dependencies**: Phase 14 (v2.1) complete

**Constraints**:
- Do NOT run `npx expo install --fix`
- Do NOT use top-level imports for expo-auth-session
- Run tests after changes
- Commit after each plan

**Plans:** 4 plans

Plans:
- [ ] 15-01-PLAN.md — Equipment photo upload: camera/gallery picker, required on create, re-upload on detail
- [ ] 15-02-PLAN.md — TaskCapabilityPicker modal height fix (85% screen, scrollable)
- [ ] 15-03-PLAN.md — Dynamic page headers: Stack.Screen titles on equipment and event routes
- [ ] 15-04-PLAN.md — Mandatory selfie clock-in completion: runtime guard, bypass audit, prominent CTA
