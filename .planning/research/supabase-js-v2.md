# Supabase JS v2 — Research Notes

Source: Context7 MCP documentation lookup

## Installation (React Native / Expo)

```bash
npx expo install @supabase/supabase-js
npx expo install @react-native-async-storage/async-storage
npx expo install react-native-url-polyfill
```

## Client Setup

```ts
// lib/supabase.ts
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,  // MUST be false for React Native
  },
});
```

## Critical React Native Pattern: AppState Handling

```ts
import { AppState } from 'react-native';

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
```

## Auth API

- `signUp({ email, password, options: { data: { full_name, role } } })`
- `signInWithPassword({ email, password })`
- `signOut()`
- `getSession()` — fast, in-memory
- `getUser()` — server-verified, use for permission checks
- `onAuthStateChange(callback)` — events: SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED
- `resetPasswordForEmail(email, { redirectTo })` — deep link for Expo
- `updateUser({ password })` — after reset flow

## Database API

- `.from('table').select('*')` — basic read
- `.from('table').select('id, name, related_table(col)')` — joins
- `.insert({}).select().single()` — insert + return
- `.update({}).eq('id', id).select().single()` — update
- `.upsert({}).select().single()` — upsert on PK
- `.delete().eq('id', id)` — delete
- Filters: `.eq()`, `.neq()`, `.gt()`, `.gte()`, `.lt()`, `.lte()`, `.like()`, `.ilike()`, `.in()`, `.is()`, `.contains()`

## Storage API

- `.from('bucket').upload(path, data, { contentType, upsert })` — upload
- `.from('bucket').getPublicUrl(path)` — public URL
- `.from('bucket').createSignedUrl(path, expiresIn)` — private URL
- `.from('bucket').list(prefix, { limit, sortBy })` — list files
- `.from('bucket').remove([paths])` — delete

## Realtime API

```ts
const channel = supabase
  .channel('channel-name')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'clock_ins' }, handleChange)
  .on('presence', { event: 'sync' }, handlePresenceSync)
  .on('broadcast', { event: 'typing' }, handleBroadcast)
  .subscribe();

// Presence tracking
channel.track({ user_id, display_name, online_at });
channel.untrack();
supabase.removeChannel(channel);
```

## RLS Pattern

```sql
-- Role-based: read role from profile lookup
CREATE POLICY "Admins read all"
  ON public.equipment
  FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );
```

## TypeScript Types

```bash
npx supabase gen types typescript --project-id YOUR_ID > lib/database.types.ts
```

Then: `createClient<Database>(url, key, options)` for full type inference.

## Key Gotchas for React Native
1. `detectSessionInUrl: false` — MUST set this
2. `react-native-url-polyfill/auto` — import before anything else
3. AppState listener for token refresh start/stop
4. Never use `service_role` key in mobile app
5. Enable Replication for tables that need realtime
