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

---
---

## Milestone: v2.0 — Event Flow Overhaul

**Key concept:** Tasks and skills are THE SAME THING. A member's "skills" = "tasks they can do."

---

## Phase 8: UI Bug Fixes

### R8.1 — KeyboardAvoidingView on All Screens
- Every screen with text input wraps content in KeyboardAvoidingView + ScrollView
- Keyboard must never block any button, link, or interactive element
- `keyboardShouldPersistTaps="handled"` on all ScrollViews
- **Test**: On each input screen, focus bottom-most input -> verify submit button visible above keyboard

### R8.2 — Sign-Up Button Loading + Confirmation
- Sign-up button shows loading spinner while request is in flight
- Button disabled during loading (prevent double-press)
- On success: show "Check your email to confirm" screen with link to sign in
- **Test**: Tap sign-up -> verify spinner -> verify disabled -> on success verify confirmation screen

### R8.3 — Profile Photo Picker
- Tap avatar on profile screen opens photo picker (camera or gallery)
- Selected photo uploaded to Supabase Storage
- Avatar updates in real-time on profile and team directory
- **Test**: Tap avatar -> select photo -> verify upload -> verify avatar_url updated in profile

### R8.4 — Admin Auto-Promotion + Invite Flow
- First user to register is auto-promoted to admin role (via Supabase trigger or app logic)
- Admins can invite new users and set their role
- If no admin exists and user registers, they become admin
- **Test**: Fresh database -> first register -> verify role=admin -> second register -> verify role=member

### R8.5 — Google Sign-In Expo Go Handling
- Detect Expo Go environment at runtime
- In Expo Go: hide Google Sign-In button OR show tooltip "Available in production build"
- In production build: Google Sign-In works normally (already implemented with lazy-load)
- **Test**: In Expo Go -> verify button hidden or shows message -> no crash

---

## Phase 9: Task System Rework

### R9.1 — Master Task List CRUD
- Admin screen to manage master task list (reusable across events)
- Each master task has: name, description, category, estimated duration
- Admin can create, edit, archive master tasks
- Categories reuse existing SkillCategory: Audio, Visual, Lighting, Music, Setup, Technical
- **Test**: Admin creates task "Sound Check" with 15min estimate -> edit -> archive -> verify lifecycle

### R9.2 — Profile Task Capabilities
- Profile screen has "My Tasks" section showing which master tasks the member can do
- Members select from master task list (multi-select)
- Each capability has a proficiency level (beginner, intermediate, expert)
- Maps to existing `skills` table (skill_name matches master task name)
- **Test**: Member adds "Sound Check" capability at intermediate level -> verify in skills table

### R9.3 — Admin Capability Management
- Admins can view and edit any member's task capabilities from team directory
- Admin can add/remove capabilities and set proficiency for any member
- **Test**: Admin adds "Camera Setup" to Member B's capabilities -> verify appears in Member B's profile

### R9.4 — Capability Matching Engine
- Given event tasks and available members, compute who can do what
- Rank candidates by proficiency level (expert > intermediate > beginner)
- Flag tasks that no available member can do (skill gap)
- **Test**: Event needs "Livestream" + "Sound Check" -> 2 members with varying proficiency -> verify ranking + gap detection

---

## Phase 10: Event Creation + RSVP

### R10.1 — Enhanced Event Creation
- Event form adds: clock-in time (separate from start time), task selection from master list, equipment selection, notes per task
- Clock-in time = when team should arrive (before event starts)
- Tasks selected from master task list with optional per-event notes and time estimates
- Equipment selection from existing inventory
- **Test**: Create event with clock-in 30min before start, 3 tasks, 2 equipment items -> verify all stored

### R10.2 — RSVP System
- Team members see event and respond: "Attending" / "Late" + proposed arrival time / "Absent" + reason
- RSVP stored in event_rsvps table (already exists)
- One RSVP per user per event, can be changed
- Event detail shows all RSVPs grouped by status
- **Test**: Member RSVPs "Late" at 9:30am -> change to "Attending" -> verify latest RSVP shown

### R10.3 — Admin Late Approval
- Late RSVPs with proposed_time require admin approval
- Admin sees pending late requests on event detail
- Admin can approve or deny with one tap
- Denied late = treated as absent for assignment purposes
- Notification sent to member on approval/denial
- **Test**: Member RSVPs late -> admin approves -> verify admin_approved=true -> admin denies another -> verify treated as absent

### R10.4 — Event RSVP Notifications
- Notification to all when new event is created
- Notification to member when late request approved/denied
- **Test**: Create event -> verify all members notified -> approve late -> verify member notified

---

## Phase 11: Clock-In + Smart Task Assignment

### R11.1 — Enhanced Clock-In
- Clock-in compares time against event clock_in_time
- If clocked in late AND no approved late RSVP → marked as "unapproved late"
- Unapproved late visually distinct from approved late in attendance list
- **Test**: Event clock-in at 8:00 -> member clocks in 8:15 without late RSVP -> verify unapproved late flag

### R11.2 — Clock-In Notifications
- When any person clocks in, notification sent to all team members for that event
- Notification includes: who clocked in, on-time/late status
- **Test**: Member A clocks in -> verify Member B receives notification with name and status

### R11.3 — Smart Task Assignment Engine
- After clock-in phase, app suggests task assignments
- Algorithm: for each event task, find clocked-in members whose capabilities include that task
- Rank by: proficiency level (expert first), then by fewest current assignments (load balance)
- Output: suggested assignment map (task → member(s))
- Admin reviews and can override any suggestion
- **Test**: 3 tasks, 4 members clocked in with varying capabilities -> verify suggestions ranked correctly

### R11.4 — Multi-Person + Sequential Assignment
- Multiple people can be assigned to ONE task (team tasks like "Stage Setup")
- One person can be assigned to multiple tasks sequentially (do task A, then task B)
- Task assignment UI supports add/remove assignees
- **Test**: Assign 3 people to "Stage Setup" -> verify all 3 in task_assignments -> assign 1 person to 2 sequential tasks

### R11.5 — Task Ordering (Parallel/Sequential)
- Admin can mark tasks as parallel (can happen simultaneously) or sequential (must wait)
- Sequential tasks have explicit depends_on relationships
- Assignment engine respects ordering: don't suggest assigning someone to task B if task A (which they're doing) hasn't completed
- **Test**: Mark Task A → Task B as sequential, Task C as parallel -> verify Task B blocked until A completes -> Task C available immediately

---

## Phase 12: Live Event Tracking + Notifications

### R12.1 — Task Start/Complete Tracking
- "Start Task" button on assigned task → records started_at, sends notification to team
- "Complete Task" button → records completed_at, calculates actual_minutes, sends notification
- Task time tracking: started_at → completed_at = actual_minutes
- **Test**: Start task -> verify started_at set + notification -> complete -> verify completed_at + actual_minutes calculated

### R12.2 — Next-Task Suggestion
- When a member completes their task, app suggests their next task
- Suggestion based on: remaining uncompleted tasks matching their capabilities, respecting ordering
- If no suitable tasks remain: "All your tasks are done! 🎉"
- **Test**: Member completes Task A -> has capability for Task C (not started) -> verify Task C suggested

### R12.3 — Late Joiner Tracking
- If someone clocks in late and is assigned to an already in-progress task → notification to team
- Notification: "[Name] joined [Task] (in progress)"
- **Test**: Task X in progress -> Member B clocks in late, assigned to Task X -> verify notification sent

### R12.4 — Skill Gap Warning
- Before/during event: if any event task has no available member with that capability → warning
- Warning notification to admin: "No one available can do [Task]. Consider cross-training."
- Shown on event detail screen as alert
- **Test**: Event needs "Livestream" -> no clocked-in member has it -> verify warning fires

### R12.5 — Full Notification System
- All notification types: person clocked in, task started, task completed, assigned/reassigned, late request approved/denied, new event created, skill gap warning
- Notifications go to ALL team members (not just admin)
- Use existing push notification infrastructure (expo-notifications)
- **Test**: Trigger each of the 7 notification types -> verify all team members receive them

---

## Phase 13: Analytics v2

### R13.1 — Clock-In Punctuality Tracking
- For each event: compare each member's clock-in time vs expected clock-in time
- Calculate: average punctuality per member, per event, overall
- Display: punctuality chart on analytics dashboard
- **Test**: 5 events with varied clock-in times -> verify punctuality calculation matches expected

### R13.2 — Task Duration Analytics
- Track actual_minutes for every task completion
- Compare against estimated_minutes from master task list
- Display: average duration by task type, estimate accuracy percentage
- **Test**: Complete tasks with known times -> verify average duration by type -> verify estimate accuracy

### R13.3 — Who-Did-What History
- Per-member view: which tasks they completed at which events with duration
- Per-event view: all tasks with who did them and how long
- Accessible from both member profile and event detail
- **Test**: Member A completes 3 tasks across 2 events -> verify history shows all 3 with correct durations

---

## Phase 14: User Feedback Fixes (v2.1)

### R14.1 — Home Screen Redesign
- When event is active: live command center with clock-in feed (selfie + name + time), task progress (in-progress/completed/remaining), notification stream. Prominent "Clock In" button if user hasn't clocked in.
- When no event active: upcoming events list, quick stats, recent activity.
- **Test**: Create active event -> clock in users -> verify feed shows selfies and task status. Verify upcoming view when no active event.

### R14.2 — Event Creation Form Fixes
- Date/time fields use scrollable pickers (not text input)
- Tasks list starts empty, admin adds from master task list per event
- Equipment list starts empty, admin adds from inventory per event
- Clean visual header
- **Test**: Create event -> verify date picker is scrollable -> verify task/equipment lists start empty -> add tasks from master list.

### R14.3 — Task Permissions + Proficiency Model
- Both admin AND members can create tasks in master task list. Only admin creates events.
- Three proficiency levels per person per task: "Can Do" (primary), "Can Help" (assist), "Can't Do" (never assigned)
- Admin can assign/change any member's proficiency. Members set their own.
- Auto-assignment prioritizes "Can Do" first, then "Can Help" for reassignment.
- **Test**: Member creates master task -> verify succeeds. Member tries to create event -> verify blocked. Set proficiency levels -> verify auto-assignment order.

### R14.4 — Inventory Photos + Handoff
- Equipment photo upload via camera or gallery to Supabase Storage
- Every item tracks current holder
- Handoff: either person initiates, logs transfer with timestamp
- "My Equipment" filter for members
- Transfer history per item
- **Test**: Upload photo -> verify stored. Initiate handoff -> verify holder changes + history entry. Filter My Equipment -> verify only held items shown.

### R14.5 — Clock-In with Mandatory Selfie
- No selfie = no clock-in (enforced)
- Selfie stored in Supabase Storage with timestamp
- Selfie + name + time appears in home screen live feed during active event
- Late clock-ins visually marked differently in feed
- **Test**: Attempt clock-in without selfie -> verify blocked. Clock in with selfie -> verify appears in feed. Late clock-in -> verify visual distinction.

### R14.6 — Team Invite Flow
- Admin enters email -> invite sent -> new user signs up with that email -> auto-added to team
- Show pending/accepted status in team directory
- **Test**: Admin invites email -> verify pending status shown. User signs up with invited email -> verify auto-joined with accepted status.

### R14.7 — Analytics Access Control
- Admin: sees all members' data, can filter by person, sees team-wide aggregates
- Regular member: sees only their own analytics
- Person-filter dropdown visible only to admin
- **Test**: Log in as member -> verify only own data shown. Log in as admin -> verify all data + person filter dropdown.

### R14.8 — Notification Improvements
- All 8 notification types: event created, person clocked in (with selfie reference), task started, task completed, assigned/reassigned, late request approved/denied, skill gap warning
- **Test**: Trigger each notification type -> verify fires correctly with correct content.
