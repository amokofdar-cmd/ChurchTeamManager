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

## Phase Summary

| # | Phase | Requirements | Key Deliverable |
|---|-------|-------------|-----------------|
| 1 | Auth + Team | R1.1-R1.5 | Login, profiles, team directory |
| 2 | Equipment | R2.1-R2.5 | Inventory with photos + handoff tracking |
| 3 | Events + Clock-In + Tasks | R3.1-R3.7 | Event timeline, selfie attendance, task management |
| 4 | Skills + Failover | R4.1-R4.5 | Skill database, failover suggestions, SPOF detection |
| 5 | Analytics | R5.1-R5.5 | Dashboard with attendance/task/capacity metrics |
| 6 | Polish | R6.1-R6.6 | Notifications, offline, dark mode, process ordering |
| 7 | Audit + Retro | R7.1-R7.6 | Security/performance/a11y audits, documentation |
