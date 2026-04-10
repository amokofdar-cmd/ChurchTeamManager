/**
 * Phase 15-03: Dynamic page headers.
 *
 * Ensures that every screen that previously showed raw route params now
 * sets a Stack.Screen title so Expo Router renders a readable header.
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';

const FILES = {
  equipmentDetail: resolve(__dirname, '../../app/equipment/[id].tsx'),
  equipmentNew: resolve(__dirname, '../../app/equipment/new.tsx'),
  eventDetail: resolve(__dirname, '../../app/event/[id].tsx'),
  eventNew: resolve(__dirname, '../../app/event/new.tsx'),
} as const;

describe('Phase 15-03: Page headers via Stack.Screen', () => {
  it('equipment/[id] sets a dynamic title from selectedItem.name', () => {
    const src = readFileSync(FILES.equipmentDetail, 'utf8');
    expect(src).toMatch(/import\s*\{[^}]*Stack[^}]*\}\s*from\s*['"]expo-router['"]/);
    expect(src).toMatch(/Stack\.Screen[\s\S]*selectedItem\?\.name/);
  });

  it('equipment/new sets title to "Add Equipment"', () => {
    const src = readFileSync(FILES.equipmentNew, 'utf8');
    expect(src).toMatch(/import\s*\{[^}]*Stack[^}]*\}\s*from\s*['"]expo-router['"]/);
    expect(src).toMatch(/title:\s*['"]Add Equipment['"]/);
  });

  it('event/[id] sets a dynamic title from selectedEvent.title', () => {
    const src = readFileSync(FILES.eventDetail, 'utf8');
    expect(src).toMatch(/import\s*\{[^}]*Stack[^}]*\}\s*from\s*['"]expo-router['"]/);
    expect(src).toMatch(/Stack\.Screen[\s\S]*selectedEvent\?\.title/);
  });

  it('event/new sets title to "Create Event"', () => {
    const src = readFileSync(FILES.eventNew, 'utf8');
    expect(src).toMatch(/import\s*\{[^}]*Stack[^}]*\}\s*from\s*['"]expo-router['"]/);
    expect(src).toMatch(/title:\s*['"]Create Event['"]/);
  });

  it('does not leave any file showing raw route params as UI headers', () => {
    // Basic sanity: none of the four files should have a literal `[id]` or
    // `new` string rendered in a Text component (these would have been raw
    // route params if they slipped through).
    for (const path of Object.values(FILES)) {
      const src = readFileSync(path, 'utf8');
      expect(src).not.toMatch(/<Text[^>]*>\s*\[id\]/);
    }
  });
});
