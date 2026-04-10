/**
 * Regression test for Phase 15-02: TaskCapabilityPicker modal height fix.
 *
 * The modal previously used `maxHeight: '85%'` without an explicit height,
 * so the bottom sheet collapsed to content size and was barely visible.
 *
 * This test asserts at source-level that:
 *   1. Both call sites (profile + team) use `height: '85%'`, not `maxHeight`.
 *   2. TaskCapabilityPicker is wrapped in a flex-1 container so its internal
 *      ScrollView gets a bounded parent.
 *
 * Source-level assertion is chosen over component rendering because the
 * tab screens pull in heavy Expo Router / NativeWind dependencies and the
 * fix is purely structural.
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';

const PROFILE_PATH = resolve(__dirname, '../../app/(tabs)/profile.tsx');
const TEAM_PATH = resolve(__dirname, '../../app/(tabs)/team.tsx');

describe('Phase 15-02: Task picker modal height fix', () => {
  const profileSource = readFileSync(PROFILE_PATH, 'utf8');
  const teamSource = readFileSync(TEAM_PATH, 'utf8');

  describe('profile.tsx modal', () => {
    it('uses explicit height 85% (not maxHeight) for the bottom sheet', () => {
      expect(profileSource).toMatch(/height: '85%'/);
      expect(profileSource).not.toMatch(/maxHeight: '85%'/);
    });

    it('wraps TaskCapabilityPicker in a flex-1 container', () => {
      // Look for the pattern: <View className="flex-1"> ... <TaskCapabilityPicker
      const flexWrapPattern =
        /<View className="flex-1">[\s\S]{0,200}<TaskCapabilityPicker/;
      expect(profileSource).toMatch(flexWrapPattern);
    });
  });

  describe('team.tsx modal', () => {
    it('uses explicit height 85% (not maxHeight) for the bottom sheet', () => {
      expect(teamSource).toMatch(/height: '85%'/);
      expect(teamSource).not.toMatch(/maxHeight: '85%'/);
    });

    it('wraps TaskCapabilityPicker in a flex-1 container', () => {
      const flexWrapPattern =
        /<View className="flex-1">[\s\S]{0,200}<TaskCapabilityPicker/;
      expect(teamSource).toMatch(flexWrapPattern);
    });
  });
});
