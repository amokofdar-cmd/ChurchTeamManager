/**
 * Phase 15-01: Equipment photo upload tests.
 *
 * Validates that the equipment create form requires a photo and that the
 * upload service is wired in. Source-level assertions are chosen for the
 * UI wiring because the full screen component pulls in heavy navigation
 * dependencies; the store test covers runtime behavior.
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';

const NEW_EQUIPMENT_PATH = resolve(__dirname, '../../app/equipment/new.tsx');
const EQUIPMENT_DETAIL_PATH = resolve(__dirname, '../../app/equipment/[id].tsx');

describe('Phase 15-01: Equipment photo upload — create form', () => {
  const source = readFileSync(NEW_EQUIPMENT_PATH, 'utf8');

  it('imports uploadEquipmentPhoto service', () => {
    expect(source).toMatch(/import\s*\{[^}]*uploadEquipmentPhoto[^}]*\}\s*from\s*['"].*services\/equipment['"]/);
  });

  it('imports expo-image-picker for camera and gallery', () => {
    expect(source).toMatch(/import\s*\*\s*as\s+ImagePicker\s*from\s*['"]expo-image-picker['"]/);
  });

  it('uses launchCameraAsync for "Take Photo" action', () => {
    expect(source).toMatch(/ImagePicker\.launchCameraAsync/);
  });

  it('uses launchImageLibraryAsync for "Choose from Gallery" action', () => {
    expect(source).toMatch(/ImagePicker\.launchImageLibraryAsync/);
  });

  it('blocks save when photo is missing (Photo required alert)', () => {
    expect(source).toMatch(/Photo required/);
  });

  it('disables the Add Equipment button when photoUri is null', () => {
    expect(source).toMatch(/disabled=\{[^}]*!photoUri[^}]*\}/);
  });

  it('calls uploadEquipmentPhoto after createEquipment succeeds', () => {
    // Ensure createEquipment call appears before uploadEquipmentPhoto in handleSave
    const createIdx = source.indexOf('createEquipment({');
    const uploadIdx = source.indexOf('uploadEquipmentPhoto(');
    expect(createIdx).toBeGreaterThan(-1);
    expect(uploadIdx).toBeGreaterThan(-1);
    expect(uploadIdx).toBeGreaterThan(createIdx);
  });

  it('updates equipment row with returned photo_url', () => {
    expect(source).toMatch(/updateEquipment\([^)]*photo_url/);
  });
});

describe('Phase 15-01: Equipment photo upload — detail screen', () => {
  const source = readFileSync(EQUIPMENT_DETAIL_PATH, 'utf8');

  it('imports uploadEquipmentPhoto', () => {
    expect(source).toMatch(/uploadEquipmentPhoto/);
  });

  it('imports expo-image-picker', () => {
    expect(source).toMatch(/import\s*\*\s*as\s+ImagePicker\s*from\s*['"]expo-image-picker['"]/);
  });

  it('exposes a Change photo button gated on admin/lead role', () => {
    expect(source).toMatch(/Change photo/);
    // The pressable should be inside an isAdminOrLead conditional block
    const changePhotoIdx = source.indexOf('Change photo');
    const precedingSlice = source.substring(Math.max(0, changePhotoIdx - 400), changePhotoIdx);
    expect(precedingSlice).toMatch(/isAdminOrLead/);
  });

  it('shows an uploading overlay while the upload is in-flight', () => {
    expect(source).toMatch(/isUploadingPhoto/);
  });
});
