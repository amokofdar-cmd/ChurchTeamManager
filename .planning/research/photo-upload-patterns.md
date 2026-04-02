# Photo Upload Flow UX Patterns

## Research Date: April 2026 (Updated)

Previous research: Expo ImageManipulator implementation notes retained below.

---

## Key Findings

### 1. Airbnb's Photo Upload Architecture

Airbnb is considered a gold standard for photo upload UX:

- **HTML5 multi-file upload**: Drag-and-drop from desktop, multi-select from camera roll on mobile
- **Asynchronous processing**: Upload happens via background job workers feeding off a queue -- the UI never blocks
- **Progressive display**: Photos appear as thumbnails immediately (from local file) while upload completes in background
- **CSS3 progress animations**: Smooth progress bar transitions provide continuous feedback
- **Server-side compression**: Images compressed after upload for different display sizes (thumbnail, medium, full)
- **Photo categorization**: Mobile uses tag-based categorization (simpler); desktop uses dropdowns

### 2. Progressive Upload Pattern

The best photo upload experiences follow this pattern:

```
User captures/selects photo
       |
   Local thumbnail appears instantly (from device file)
       |
   Client-side compression (resize + quality reduction)
       |
   Upload begins in background
       |
   Progress indicator on thumbnail
       |
   Upload complete -- thumbnail updates to server version
       |
   Success confirmation (checkmark overlay)
```

Key principle: **Show the photo immediately from local storage; upload in the background.** The user should never wait for an upload before seeing their photo or continuing their task.

### 3. Client-Side Image Compression

Before uploading, compress images on the device:

- **Target size**: 200KB - 1MB for documentation photos; 1-3MB for high-quality reference images
- **Format strategy**: JPEG for all photographs (never PNG for photos -- identical visual quality at 5-10x smaller file size); PNG only for logos/charts/transparency
- **Quality setting**: JPEG quality 70-80% is the sweet spot (minimal visual loss, significant size reduction)
- **Resolution cap**: Resize to max 2048px on longest edge for documentation photos (phone cameras capture 4000-8000px which is unnecessary)
- **Progressive JPEG**: Encode as progressive JPEG so images load in stages (low-res preview first, then full quality)

### 4. Retry and Error Handling

Upload failures are common on mobile networks. Best practices:

- **Automatic retry**: Retry failed uploads 3 times with exponential backoff (2s, 4s, 8s)
- **Chunk-based upload**: For large files, use multipart/chunked uploads so only failed chunks need retrying
- **Network-aware logic**: Monitor connection quality; adjust chunk size and timeouts dynamically
- **Queue persistence**: If app is backgrounded or killed, pending uploads resume on next launch
- **Clear error states**: Show specific error ("Upload failed - no internet" vs. "File too large") with manual retry button
- **Never lose the photo**: Always keep the local copy until upload is confirmed by server

### 5. Camera Capture UX

For apps that capture photos directly (not just pick from gallery):

- **In-app camera**: Custom camera view with guidance overlays (framing guides, tip text)
- **Auto-capture vs. manual**: Manual shutter for most cases; auto-capture only for selfies with countdown
- **Flash control**: Auto flash with manual override toggle
- **Review before upload**: Show captured photo with "Retake" and "Use Photo" options
- **Orientation handling**: Auto-detect and correct photo orientation regardless of how phone is held
- **Multiple capture**: Allow capturing several photos in sequence without returning to the form between each

---

## Detailed Upload Flow Patterns

### Pattern 1: Capture-First Flow (Equipment Documentation)
Best for: Setup verification, equipment condition photos

```
1. User taps "Take Photo" on a checklist item
2. Camera opens with guidance text ("Photo the sound board setup")
3. User captures photo
4. Preview screen: "Retake" | "Use Photo"
5. Photo appears in checklist with upload progress
6. Checkmark appears when upload completes
7. User continues to next checklist item
```

### Pattern 2: Gallery-Pick Flow (Existing Photos)
Best for: Adding photos to equipment records, uploading reference images

```
1. User taps "Add Photo" on an item
2. System picker opens (camera roll / files)
3. User selects one or more photos
4. Thumbnails appear immediately in the app
5. Background compression + upload begins
6. Progress indicators on each thumbnail
7. All complete -- thumbnails show checkmarks
```

### Pattern 3: Batch Upload Flow (Event Documentation)
Best for: Post-event documentation, setup/teardown photo records

```
1. User taps "Upload Photos" on an event/service
2. Multi-select picker opens
3. User selects multiple photos (up to 10-20)
4. Grid of thumbnails appears with individual progress bars
5. Uploads happen in parallel (2-3 concurrent uploads)
6. Failed uploads show retry button
7. Summary: "8 of 10 uploaded" with option to retry failures
```

### Pattern 4: Selfie Capture Flow (Clock-In)
Best for: Attendance verification

```
1. User taps "Clock In"
2. Front camera activates with face-framing guide
3. Countdown: 3... 2... 1... auto-capture
4. Brief preview (1 second) then auto-accept
5. Clock-in confirmed with timestamp + photo thumbnail
```

---

## UX Best Practices Summary

### Pre-Upload
1. **Validate before upload**: Check file type and size before attempting upload
2. **Show file preview**: Thumbnail of selected/captured image for verification
3. **Allow removal**: User can delete or replace selected files before upload
4. **Multiple sources**: Camera, photo library, and files app as input sources
5. **Guidance overlays**: Show framing guides and tip text on camera view

### During Upload
6. **Progress indicators**: Per-file progress bar or percentage
7. **Background upload**: Never block the UI; user can continue other tasks
8. **Concurrent uploads**: Upload 2-3 files simultaneously; queue the rest
9. **Compression on-device**: Resize and compress before sending to reduce upload time
10. **Thumbnail from local file**: Show the image immediately, don't wait for server

### After Upload
11. **Success confirmation**: Checkmark overlay or success badge on thumbnail
12. **Error specificity**: "No internet connection" not "Upload failed"
13. **Manual retry button**: Prominent retry option on failed uploads
14. **Upload queue persistence**: Resume uploads if app was backgrounded
15. **Never lose user's photo**: Keep local copy until server confirms receipt

### Error Recovery
16. **Automatic retry**: 3 retries with exponential backoff
17. **Graceful degradation**: Store photos locally if all retries fail; sync later
18. **Batch retry**: "Retry All Failed" button for batch uploads
19. **Network detection**: Pause uploads on poor connectivity; resume on good connection
20. **Clear queue management**: User can see pending/failed/completed uploads

---

## Anti-Patterns to Avoid

### 1. Blocking UI During Upload
- Never show a modal spinner that prevents interaction
- Never make the user wait on a "Uploading..." screen
- The photo should appear locally and upload happens invisibly

### 2. Form Reset on Upload Failure
- If an upload fails, never clear the form or lose other entered data
- Keep the photo selection intact; show a retry option
- The user should never have to re-capture or re-select a photo

### 3. Forcing One Photo at a Time
- For batch scenarios, always support multi-select
- Individual upload flows for each photo multiply friction
- Support sequential capture (snap multiple photos, then upload all)

### 4. No Compression Before Upload
- Uploading raw 8MB camera photos over mobile data is hostile
- Always compress client-side before upload
- Users on limited data plans will abandon the app

### 5. Vague Error Messages
- "Upload failed" tells the user nothing
- Be specific: "Photo too large (max 5MB)", "No internet connection", "Server error - try again"
- Include actionable next steps in every error message

### 6. No Offline Handling
- If the user captures a photo while offline, it should be queued
- Show "Pending upload" status clearly
- Auto-upload when connectivity returns
- Never show an error for being offline during capture -- only during sync

### 7. Requiring Perfect Network Conditions
- Mobile networks are unreliable -- design for it
- Chunked uploads, automatic retry, and queue persistence are not optional
- Test on 3G/slow connections, not just WiFi

### 8. Camera Opening Without Permission Prompt
- Explain why you need camera access before requesting it
- "We need camera access to take setup verification photos" -- not a bare system prompt

---

## Specific Recommendations for ChurchTeamManager

### Photo Use Cases in Our App
1. **Setup Verification Photos**: Prove equipment is set up correctly (checklist items)
2. **Equipment Condition Photos**: Document condition during check-in/check-out
3. **Clock-In Selfies**: Attendance verification with selfie
4. **Damage/Issue Reports**: Photo evidence of equipment problems
5. **Reference Photos**: "This is how Camera 1 should be positioned"

### Implementation (Expo / React Native)

#### Compression Strategy
```ts
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const compressed = await manipulateAsync(
  uri,
  [{ resize: { width: 1200 } }],
  { compress: 0.7, format: SaveFormat.JPEG }
);
```
- JPEG quality 0.7 for photos (good balance of quality/size)
- Max dimension 1200px (sufficient for mobile display)
- Use `expo-image-manipulator` for resize + compress

#### Camera UX
- **Full-screen camera preview** with minimal UI overlay
- **Front-facing default** for selfie clock-in; back camera for equipment
- **Large capture button** (80px+) centered at bottom
- **Instant preview** after capture with Accept/Retake options
- **Flash toggle** visible but not prominent

#### Photo Selection
- **Action sheet**: "Take Photo" / "Choose from Library" / "Cancel"
- Present options BEFORE opening camera
- Default to camera for "add new" flows, gallery for "change existing"

#### Progress Indication
- **Circular progress ring** around thumbnail during upload
- **Checkmark overlay** on successful upload
- **Error badge** (red exclamation) on failed upload with retry button
- Never block the user from continuing while upload is in progress

#### Offline Handling
- Queue photo uploads when offline
- Store compressed image locally with metadata
- Upload queue processes automatically when back online
- Show "Pending upload" badge on queued items

### Implementation Priorities

#### Must-Have (v1)
1. In-app camera with guidance text
2. Client-side compression (JPEG 0.7, max 1200px, target under 1MB)
3. Background upload with progress ring on thumbnail
4. Offline capture queue with auto-sync
5. Automatic retry (3x with exponential backoff)
6. Review before upload ("Retake" / "Use Photo")

#### Should-Have (v1.1)
7. Multi-photo capture (take several without leaving camera)
8. Batch upload from gallery (multi-select)
9. Upload queue UI (pending/uploading/failed/completed)
10. Progressive JPEG loading (low-res first)

#### Nice-to-Have (v2)
11. Photo annotations (draw arrows/circles to highlight issues)
12. Reference photo overlay (ghost image of "correct" setup)
13. Auto-tagging by date, service, equipment item
14. Side-by-side before/after comparison view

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

### Technical Architecture
- **Compression**: expo-image-manipulator (client-side)
- **Upload**: Multipart upload to Supabase Storage with chunking for files over 1MB
- **Local storage**: SQLite/AsyncStorage for offline queue metadata; file system for images
- **Thumbnails**: Generate 150px and 600px thumbnails server-side after upload
- **Retention**: Keep photos for 1 year; archive/delete automatically unless flagged as reference
- **CDN**: Serve photos via Supabase CDN for fast loading in feeds and dashboards

---

## Sources
- [Airbnb Engineering - HTML5 Photo Manager](https://medium.com/airbnb-engineering/switching-to-a-html5-photo-manager-bigger-better-faster-stronger-96a6113b02ee)
- [Uploadcare - File Uploader UX Best Practices](https://uploadcare.com/blog/file-uploader-ux-best-practices/)
- [Uploadcare - Image Compression Docs](https://uploadcare.com/docs/transformations/image/compression/)
- [Catchpoint - Image Upload Best Practices](https://www.catchpoint.com/blog/image-upload-best-practices)
- [Filestack - High Resolution Image Uploads](https://blog.filestack.com/high-resolution-image-uploads/)
- [Medium - Developer's Guide to Uploading Images](https://medium.com/@digveshparab123/a-developers-guide-to-uploading-images-best-practices-and-methods-2ecb20133928)
- [PortoTheme - File Upload System Features 2025](https://www.portotheme.com/10-file-upload-system-features-every-developer-should-know-in-2025/)
- [Keegan Green - Photo Uploads Case Study](http://www.keegangreen.com/case-study-photo-uploads)
- [SaaS Websites - Image Upload UI Examples](https://saaswebsites.com/userflows-tag/image-upload-ui-user-flow-examples-design/)
- [Imagify - Optimize Images for Mobile](https://imagify.io/blog/how-to-optimize-images-for-mobile/)
