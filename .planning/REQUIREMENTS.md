# Requirements — ChurchTeamManager

All requirements are testable. Each has acceptance criteria that can be verified through automated tests, manual QA, or both.

---

## Phase 1: Authentication + Team Management

### R1.1 — Email/Password Authentication
- Users can register with email, password, and full name
- Users can log in with email and password
- Users can log out
- Users can reset password via email
- Session persists across app restarts (secure token storage)
- **Test**: Register -> log out -> log in -> verify session persists after app restart

### R1.2 — Profile Management
- Users can view and edit their own profile (name, avatar, phone)
- Users can upload a profile photo
- Profile photo stored in Supabase Storage with optimized dimensions
- **Test**: Edit profile -> verify changes persist -> verify photo uploads to storage

### R1.3 — Role-Based Access Control
- Three roles: admin, lead, member
- Admins can change any user's role
- Leads cannot change roles
- Members cannot change roles
- Role determines visible UI elements and available actions
- RLS policies enforce role permissions at database level
- **Test**: For each role, verify accessible/inaccessible actions match spec

### R1.4 — Team Directory
- All active team members visible in a searchable list
- Each member card shows: name, avatar, role, skills summary
- Admins can deactivate members (soft delete, not hard delete)
- Admins can invite new members via email
- **Test**: View directory -> search -> verify results -> admin deactivates member -> verify hidden from active list

### R1.5 — Onboarding Flow
- New users see a guided setup: profile photo, phone number, initial skills selection
- Onboarding can be skipped but prompts reappear until completed
- **Test**: New registration -> verify onboarding appears -> complete -> verify profile populated

---

## Phase 2: Equipment Inventory

### R2.1 — Equipment CRUD
- Admins can add equipment with: name, description, category, photo
- Equipment categories: Audio, Visual, Lighting, Furniture, Cables, Other
- Admins can edit equipment details
- Admins can retire equipment (soft delete)
- **Test**: Create -> read -> update -> retire -> verify lifecycle

### R2.2 — Equipment Photos
- Each equipment item has a primary photo
- Photos captured via camera or selected from gallery
- Photos compressed before upload (max 1MB)
- Photos stored in Supabase Storage with signed URLs
- **Test**: Add photo via camera -> verify upload -> verify display -> verify compression

### R2.3 — Equipment Handoff
- Any authenticated user can hand off equipment to another team member
- Handoff records: from_user, to_user, timestamp, optional notes, optional photo
- Current holder always visible on equipment detail
- Full handoff history viewable per equipment item
- **Test**: User A hands off to User B -> verify current_holder updated -> verify history entry

### R2.4 — Equipment Search and Filter
- Search equipment by name
- Filter by category
- Filter by status (available, in use, maintenance, retired)
- Filter by current holder
- **Test**: Add 5 items across categories -> verify each filter returns correct subset

### R2.5 — Equipment Status Tracking
- Status states: available, in_use, maintenance, retired
- Status changes logged with timestamp and user
- Dashboard shows equipment status summary
- **Test**: Transition through each status -> verify transitions and logs

---

## Phase 3: Events + Clock-In + Tasks

### R3.1 — Event Creation
- Admins/leads can create events with: title, type, description, start time, end time
- Event types: service, rehearsal, special, meeting
- Events can be created from templates
- Upcoming events visible to all team members
- **Test**: Create event -> verify visible to all roles -> verify required fields

### R3.2 — Event Templates
- Admins can create templates with default task lists
- Templates can be applied when creating new events
- Template tasks auto-populate in new event
- **Test**: Create template with 5 tasks -> create event from template -> verify 5 tasks appear

### R3.3 — Selfie Clock-In
- Team members open active event and tap "Clock In"
- Camera opens for selfie capture
- Selfie stored with timestamp
- Clock-in time recorded and visible to all
- One clock-in per user per event (no duplicates)
- **Test**: Clock in with selfie -> verify photo stored -> verify timestamp -> attempt duplicate -> verify rejected

### R3.4 — Live Attendance Tracker
- Active event shows realtime list of who has clocked in
- Shows who is expected but hasn't arrived
- Realtime updates via Supabase subscriptions
- **Test**: User A clocks in -> User B's screen updates within 3 seconds showing User A present

### R3.5 — Task Assignment
- Admins/leads can create tasks within an event
- Tasks can be assigned to specific team members
- Tasks have: title, description, assigned user, required skill, estimated time
- Tasks can have dependencies (must complete X before starting Y)
- Sort order defines parallel execution groups
- **Test**: Create 3 tasks with dependencies -> assign -> verify dependency order enforced

### R3.6 — Task Completion
- Assigned member can mark task complete with optional photo proof
- Admins/leads can mark tasks complete on behalf of others
- When completed on behalf, audit trail clearly shows: completed_by vs assigned_to, plus completed_on_behalf=true
- Task records actual completion time
- **Test**: Member completes task -> verify status + timestamp -> Admin completes on behalf -> verify audit fields

### R3.7 — Event Timeline View
- Chronological view of all events (past, active, upcoming)
- Active events highlighted
- Tap event to see full detail with attendance and tasks
- **Test**: Create events across dates -> verify chronological order -> verify active highlight

---

## Phase 4: Skills + Failover

### R4.1 — Skill Catalog
- Predefined skill categories: Audio (sound board, monitors, mics), Visual (projector, slides, livestream), Lighting (stage lights, house lights), Music (piano, drums, guitar, bass), Setup (chairs, stage, decorations), Technical (cables, troubleshooting)
- Admins can add new skills to catalog
- **Test**: View catalog -> verify predefined skills -> admin adds new skill -> verify appears

### R4.2 — Member Skill Profiles
- Members can add skills from catalog with proficiency level (beginner, intermediate, expert)
- Members can update their own proficiency levels
- Admins/leads can verify member skills (adds verification badge)
- Team directory shows skill tags per member
- **Test**: Member adds 3 skills -> updates proficiency -> admin verifies -> verify badge appears

### R4.3 — Skill-Based Search
- Search team members by skill name
- Filter by proficiency level
- See all members who can operate a specific piece of equipment
- **Test**: 3 members with "sound" skill at different levels -> search "sound" -> verify all 3 returned -> filter expert -> verify 1 returned

### R4.4 — Failover System
- When a team member with assigned tasks hasn't clocked in by X minutes before event start, trigger failover
- Failover shows: missing person's tasks, their required skills, and available team members with those skills ranked by proficiency
- Admins/leads can reassign tasks to available members
- **Test**: Assign task requiring "sound" to User A -> User A doesn't clock in -> failover triggers -> shows User B (expert in sound) as replacement

### R4.5 — Single Point of Failure Detection
- System identifies skills held by only one team member
- Flags these as "single points of failure" on analytics dashboard
- Recommends cross-training: "Only 1 person knows [skill]. Consider training [members with related skills]"
- **Test**: Only User A has "livestream" skill -> verify SPOF flag -> verify recommendation includes users with related "projector" skill

---

## Phase 5: Analytics

### R5.1 — Attendance Analytics
- Attendance rate per member over configurable time period
- Punctuality tracking: on-time vs late (based on event start time vs clock-in time)
- Attendance trends: improving, declining, stable
- **Test**: Generate 10 events with varied attendance -> verify rates calculated correctly -> verify trend detection

### R5.2 — Task Performance Analytics
- Average task completion time by task type
- Task completion rate per member
- Comparison: estimated vs actual time per task
- **Test**: Complete tasks with known times -> verify averages -> verify estimate accuracy calculation

### R5.3 — Team Capacity Analytics
- "Do we need more people?" metric based on: task completion times trending up, attendance gaps, skill coverage gaps
- Historical trend: setup time per event over time
- Correlation: team size vs setup time
- **Test**: Generate data showing increasing setup times -> verify "need more people" recommendation triggers

### R5.4 — Equipment Analytics
- Equipment utilization rates
- Most/least used equipment
- Equipment currently unaccounted for (no holder, not marked available)
- **Test**: Generate equipment usage data -> verify utilization calculation -> verify unaccounted detection

### R5.5 — Dashboard Summary
- Admin dashboard with key metrics at a glance
- Cards: upcoming events, attendance rate, task completion rate, equipment status, SPOF alerts
- Charts: attendance over time, setup time trend
- All data filterable by date range
- **Test**: Verify all dashboard cards populate with correct data -> verify date filter changes results

---

## Phase 6: Polish + Process + Notifications

### R6.1 — Push Notifications
- Event reminders (configurable: 1 hour, 30 min, 15 min before)
- Task assignment notifications
- Failover alerts (when coverage needed)
- Clock-in reminders for active events
- Users can configure notification preferences
- **Test**: Configure 15-min reminder -> create event -> verify notification fires at correct time

### R6.2 — Process Ordering
- Define task dependencies within events
- Visual dependency graph (which tasks block which)
- Parallel task identification (tasks with no dependencies on each other)
- Event templates include process ordering
- **Test**: Define A->B->C dependency chain + D parallel -> verify B blocked until A complete -> verify D available immediately

### R6.3 — Offline Support
- Core read operations work offline (cached data)
- Write operations queued when offline
- Sync automatically when connection restored
- Visual indicator when offline
- **Test**: Go offline -> perform actions -> go online -> verify all actions synced

### R6.4 — Dark Mode
- Full dark mode theme
- Automatic switching based on system preference
- Manual toggle in settings
- All screens verified for contrast in both modes
- **Test**: Toggle dark mode -> verify all screens render correctly -> verify contrast ratios >= 4.5:1

### R6.5 — Onboarding Improvements
- Interactive tutorial for new users
- Contextual help tooltips on first use of each feature
- "Quick start" guide accessible from settings
- **Test**: Fresh install -> verify tutorial appears -> verify tooltips on first feature use

### R6.6 — Settings
- Profile management
- Notification preferences
- Theme preference (dark/light/system)
- About / version info
- Admin: team management, skill catalog management
- **Test**: Change each setting -> verify persistence -> verify effect

---

## Phase 7: Full Audit + Retrospective

### R7.1 — Security Audit
- All RLS policies verified with test cases
- No exposed API keys or secrets
- Auth flows penetration tested
- File upload validation (type, size limits)
- /cso score >= 9/10
- **Test**: Attempt unauthorized access for each role/table combination -> verify blocked

### R7.2 — Performance Audit
- App cold start < 3 seconds
- Screen transitions < 300ms
- Image loading with progressive placeholders
- List virtualization for 100+ items
- **Test**: Measure cold start time -> measure navigation time -> load 100 equipment items -> verify smooth scroll

### R7.3 — Accessibility Audit
- All touch targets >= 44x44px
- Screen reader labels on all interactive elements
- Color contrast >= 4.5:1 on all text
- Font scaling support
- **Test**: Automated accessibility scan -> manual screen reader walkthrough

### R7.4 — End-to-End User Journey
- Complete flow: Register -> onboard -> clock in -> complete tasks -> view analytics
- Test with 3+ simultaneous users
- Test failover scenario end-to-end
- **Test**: Script full user journey -> execute -> verify all steps complete without errors

### R7.5 — Documentation
- README with setup instructions
- Contributing guide
- API documentation (Supabase schema)
- User guide with screenshots
- **Test**: New developer follows README -> successfully runs app locally

### R7.6 — Retrospective
- /retro analysis of full project
- Document lessons learned
- Performance metrics: what was estimated vs actual
- Tool effectiveness review
- **Test**: Generate retro report -> verify all phases covered -> verify actionable insights
