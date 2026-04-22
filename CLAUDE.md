# ChurchTeamManager

Church setup and media team coordination app. Replaces WhatsApp group chaos with structured event management, equipment tracking, attendance verification, skill-based failover, and data-driven analytics.

## Tech Stack

- **Runtime**: React Native + Expo SDK 52+ (cross-platform iOS/Android)
- **Routing**: Expo Router v4 (file-based routing with typed routes)
- **Styling**: NativeWind v4 (Tailwind CSS for React Native)
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **State**: Zustand with persistence middleware
- **Animations**: React Native Reanimated 3
- **Camera**: Expo Camera + Expo Image Picker
- **Testing**: Jest + React Native Testing Library

## Architecture

```
app/                    # Expo Router file-based routes
  (auth)/               # Auth group (login, register)
  (tabs)/               # Main tab navigation
    index.tsx           # Dashboard/Home
    events/             # Event management
    inventory/          # Equipment tracking
    team/               # Team & skills
    analytics/          # Analytics dashboard
  _layout.tsx           # Root layout
src/
  components/           # Reusable UI components
  hooks/                # Custom React hooks
  stores/               # Zustand stores
  services/             # Supabase service layer
  types/                # TypeScript type definitions
  utils/                # Utility functions
  constants/            # App constants, theme
supabase/
  migrations/           # SQL migrations
  seed.sql              # Development seed data
```

## Database Schema

### Core Tables

```sql
-- Team members (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'lead', 'member')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Equipment inventory
CREATE TABLE equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'maintenance', 'retired')),
  current_holder_id UUID REFERENCES profiles(id),
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Equipment handoff history
CREATE TABLE equipment_handoffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID REFERENCES equipment(id) NOT NULL,
  from_user_id UUID REFERENCES profiles(id),
  to_user_id UUID REFERENCES profiles(id),
  notes TEXT,
  photo_url TEXT,
  handed_off_at TIMESTAMPTZ DEFAULT now()
);

-- Events (services, special events)
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL DEFAULT 'service' CHECK (event_type IN ('service', 'rehearsal', 'special', 'meeting')),
  template_id UUID REFERENCES event_templates(id),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Event templates for recurring services
CREATE TABLE event_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  default_tasks JSONB DEFAULT '[]',
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Clock-in records
CREATE TABLE clock_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) NOT NULL,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  selfie_url TEXT NOT NULL,
  clocked_in_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Event tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES events(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES profiles(id),
  completed_by UUID REFERENCES profiles(id),
  completed_on_behalf BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  proof_photo_url TEXT,
  depends_on UUID[] DEFAULT '{}',
  sort_order INTEGER DEFAULT 0,
  required_skill TEXT,
  estimated_minutes INTEGER,
  actual_minutes INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Member skills
CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) NOT NULL,
  skill_name TEXT NOT NULL,
  proficiency TEXT NOT NULL DEFAULT 'beginner' CHECK (proficiency IN ('beginner', 'intermediate', 'expert')),
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, skill_name)
);

-- Skill catalog (canonical skill names)
CREATE TABLE skill_catalog (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Row Level Security

Every table has RLS enabled. Policies:
- **profiles**: Authenticated users read all active profiles. Users update own profile. Admins update any profile.
- **equipment**: All authenticated users read. Admins/leads create/update. Members update only current_holder_id during handoff.
- **events**: All authenticated users read. Admins/leads create/update.
- **clock_ins**: All authenticated users read. Users create own clock-in.
- **tasks**: All authenticated users read. Assigned user or admins/leads update status.
- **skills**: All authenticated users read. Users manage own skills. Admins verify skills.

## Roles

Roles are flexible and stored in `profiles.role`. Never hardcode team member names or fixed team sizes.

| Role | Permissions |
|------|------------|
| **admin** | Full access: manage members, events, inventory, tasks (including on behalf of others), analytics, settings |
| **lead** | Read everything, update any task status, view analytics |
| **member** | Clock in, complete assigned tasks, view schedules and inventory, manage own skills |

## Quality Gates (Non-Negotiable)

These gates apply to EVERY phase. Proven across 86 sessions and 162 tool invocations on JobOS.

### Code Quality
- TypeScript strict mode, zero `any` types
- TDD: Red -> Green -> Refactor for every feature
- ESLint + Prettier enforced
- No unused imports, no dead code

### Review Gates
- **Code-reviewer agent** after every phase (found 2 CRITICAL bugs in JobOS)
- **/review** on every feature branch — target 10/10
- **Superpowers verification-before-completion** before marking any phase done

### Design Gates
- **/frontend-design** (target 9/10) BEFORE building any screen
- **/design-review** (target 9/10) AFTER building any screen
- Empty states must guide action, never show "No data"
- Touch targets 44x44px minimum
- Contrast ratio 4.5:1 minimum
- Dark mode + light mode (services happen in dark rooms)

### Security Gates
- **/cso** (target 9/10) after auth and data-handling phases
- `npm audit` clean
- No secrets in code, .env files gitignored
- RLS policies on every Supabase table

### Testing Gates
- Tests must pass before any merge
- **/qa** (target 10/10) with live dev server after UI phases
- **/investigate** (target 10/10) for any bug — no guessing

### Research Gate
- **Context7** before writing ANY library code — no stale API usage

## Proven Tool Chains

### Building Features
```
/gsd:plan-phase -> /gsd:execute-phase -> /gsd:verify-work -> code-review agent
```

### Design Work
```
/design-consultation -> /frontend-design -> /design-review -> /gsd:ui-review
```

### Security Audit
```
/cso -> npm audit
```

### Bug Fixing
```
/investigate -> /gsd:fast -> verify
```

### Planning
```
/claude-mem:make-plan -> /gsd:plan-phase
```

## Tool Scores (From JobOS Experience)

| Tool | Score | Notes |
|------|-------|-------|
| /review | 10/10 | Essential for every branch |
| /investigate | 10/10 | Root cause analysis, never skip |
| /qa | 10/10 | Live server testing |
| /cso | 9/10 | Security audit |
| /frontend-design | 9/10 | Design before build |
| /design-review | 9/10 | Design after build |
| /design-consultation | 8/10 | Research design patterns |
| /retro | 7/10 | Session retrospectives |
| gsd:fast | 7/10 | Quick fixes |
| claude-mem:make-plan | 7/10 | Planning phases |

**WARNING**: /dispatch DOES NOT EXIST. Never reference it.

## Automatic Tools (Always Running)
- Everything Claude Code: security hooks
- Claude-Mem: session memory
- CARL: JIT behavioral rules

## Must Be Explicitly Called
- GSD, GStack (/review /cso /qa /browse /frontend-design /design-review /investigate)
- Superpowers
- Context7

## Kaizen Failure Patterns

Watch for and prevent these patterns:

1. **RUSHING** — 30% done and calling it complete. Every feature needs tests, review, and verification.
2. **TOOL SKIPPING** — Using bash when /investigate or /review exist. Use the right tool.
3. **SHALLOW WORK** — Unwired code, functions that are never called. Every line must be reachable.
4. **NO EVIDENCE** — Claiming done without test output or screenshots. Show proof.
5. **NO RESEARCH** — Building without studying what good looks like first. Context7 and competitor analysis.
6. **SMALL-FIX ADDICTION** — Endless tiny fixes avoiding the hard feature work. Ship features.
7. **IGNORING USER JOURNEY** — Backend fixes while frontend has no login page. User-facing first.

## Design Principles

- **Mobile-first**: Used standing up in a church holding equipment with one hand
- **Fast**: Every action completes in < 3 seconds
- **Dark mode + light mode**: Services happen in dark rooms
- **Big touch targets**: 44x44px minimum, one-hand operation
- **Photo-centric**: Equipment photos, selfie clock-in, task completion proof
- **Realtime**: Live "who's here" tracker is the killer feature
- **Encouraging, not punitive**: "How to improve" not "who to blame"
- **No hardcoded names**: Team sizes, member lists — everything is dynamic
- **Offline-capable**: Queue actions when offline, sync when back

## Commands

```bash
# Development
npx expo start                    # Start dev server
npx expo start --ios              # iOS simulator
npx expo start --android          # Android emulator

# Testing
npm test                          # Run Jest tests
npm test -- --coverage            # With coverage report

# Linting
npm run lint                      # ESLint check
npm run lint:fix                  # Auto-fix

# Type checking
npx tsc --noEmit                  # TypeScript check

# Database
npx supabase start                # Local Supabase
npx supabase db reset             # Reset with migrations
npx supabase migration new <name> # New migration
```

## Environment Variables

```
EXPO_PUBLIC_SUPABASE_URL=         # Supabase project URL
EXPO_PUBLIC_SUPABASE_ANON_KEY=    # Supabase anonymous key
```

Never commit `.env` files. Use `.env.example` as template.

## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:
- Before answering architecture or codebase questions, read graphify-out/GRAPH_REPORT.md for god nodes and community structure
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- After modifying code files in this session, run `graphify update .` to keep the graph current (AST-only, no API cost)

## Knowledge Base
Path: ~/SecondBrain
When you need context not in this project:
1. Read ~/SecondBrain/graphify-reports/ for architecture maps
2. Read ~/SecondBrain/Failure Log.md before debugging
3. Read ~/SecondBrain/Engineering Patterns.md before building new features
4. Read ~/SecondBrain/Pre-Project Checklist.md before starting new phases

## Location (April 22, 2026 — migrated off iCloud)

Project lives at ~/Projects/ChurchTeamManager — NOT ~/Documents/ (iCloud caused git corruption via duplicate refs: main 2, main 3, index 2/3/5, phase-* 2 — all had null SHA1 pointers. Backup at ~/ChurchTeamManager-backup-pre-icloud-fix. See ChurchOutreach precedent from April 2026).

NEVER create projects inside ~/Documents/ or ~/Desktop/ — these are iCloud-synced on macOS Sequoia.
