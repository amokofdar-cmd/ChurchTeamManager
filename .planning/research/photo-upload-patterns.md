# Photo Upload UX Patterns — Research Notes

Source: Web research on Airbnb, Uber, and mobile photo upload flows

## Best Practices from Leading Apps

### Camera UX (Selfie Clock-In)
- **Full-screen camera preview** with minimal UI overlay
- **Front-facing default** for selfie clock-in (back camera for equipment)
- **Large capture button** (80px+) centered at bottom
- **Instant preview** after capture with Accept/Retake options
- **Auto-focus and auto-exposure** — no manual controls needed
- **Flash toggle** visible but not prominent (dark room selfies)
- Timer/countdown indicator visible after capture

### Photo Selection (Equipment, Proof)
- **Action sheet**: "Take Photo" / "Choose from Library" / "Cancel"
- Present options BEFORE opening camera (not after)
- Default to camera for "add new" flows, gallery for "change existing"

### Upload Flow (Airbnb/Uber Pattern)
1. **Capture** -> instant preview
2. **Compress** before upload (max 1MB for mobile, quality 0.7)
3. **Show immediately** in UI using local URI (optimistic)
4. **Upload in background** with progress indicator
5. **Replace local URI** with remote URL on success
6. **Retry silently** on failure with error badge

### Compression Strategy
- JPEG quality 0.7 for photos (good balance of quality/size)
- Max dimension 1200px (sufficient for mobile display)
- Use Expo ImageManipulator for resize + compress
```bash
npx expo install expo-image-manipulator
```
```ts
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const compressed = await manipulateAsync(
  uri,
  [{ resize: { width: 1200 } }],
  { compress: 0.7, format: SaveFormat.JPEG }
);
```

### Progress Indication
- **Circular progress ring** around thumbnail during upload
- **Checkmark overlay** on successful upload
- **Error badge** (red exclamation) on failed upload with retry button
- Never block the user from continuing while upload is in progress

### Offline Handling
- Queue photo uploads when offline
- Store compressed image locally with metadata
- Upload queue processes automatically when back online
- Show "Pending upload" badge on queued items

## Anti-Patterns to Avoid
- **Blocking UI during upload**: User should continue working
- **No compression**: Raw 12MP photos cause slow uploads and high storage costs
- **No preview**: Taking a photo without seeing it first
- **Camera opening without permission prompt**: Explain why you need camera access
- **Losing photos on failure**: Always keep local copy until upload confirmed

## Recommendations for ChurchTeamManager

### Selfie Clock-In Flow
1. Tap "Clock In" button on event screen
2. Camera opens full-screen, front-facing, with event name overlay
3. Large capture button + flash toggle
4. Preview with timestamp overlay -> "Confirm Clock-In" / "Retake"
5. Optimistic update: show user as clocked in immediately
6. Background upload to Supabase Storage
7. On success: update clock_ins table with selfie_url

### Equipment Photo Flow
1. Action sheet: "Take Photo" / "Choose from Library"
2. Back camera default for equipment
3. Allow editing (crop to square for equipment list thumbnails)
4. Compress to max 1MB
5. Upload with progress ring on thumbnail
6. Store in `equipment/{id}/photo.jpg`

### Task Proof Photo
1. Optional: only shown when task has "requires proof" flag
2. Same capture flow as equipment
3. Timestamp + task name baked into metadata (not the image)
4. Stored in `tasks/{task_id}/proof.jpg`

### Storage Structure (Supabase)
```
avatars/
  {user_id}/avatar.jpg
equipment/
  {equipment_id}/photo.jpg
  {equipment_id}/handoffs/{handoff_id}.jpg
events/
  {event_id}/clock-ins/{user_id}.jpg
  {event_id}/tasks/{task_id}/proof.jpg
```
