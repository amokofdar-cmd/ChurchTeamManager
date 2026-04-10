import { useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useEquipmentStore } from '../../src/stores/equipmentStore';
import { useAuthStore } from '../../src/stores/authStore';
import { uploadEquipmentPhoto } from '../../src/services/equipment';
import type { EquipmentCategory } from '../../src/types/database';
import { Pressable } from 'react-native';

const CATEGORIES: EquipmentCategory[] = ['Audio', 'Visual', 'Lighting', 'Furniture', 'Cables', 'Other'];

export default function NewEquipmentScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const createEquipment = useEquipmentStore((s) => s.createEquipment);
  const updateEquipment = useEquipmentStore((s) => s.updateEquipment);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('Audio');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Camera Permission Required', 'Please enable camera access in your device settings.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.back,
      allowsEditing: true,
      quality: 1,
      mediaTypes: ['images'],
    });
    if (!result.canceled && result.assets?.[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handlePickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Gallery Permission Required', 'Please enable photo library access in your device settings.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled && result.assets?.[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !profile) return;
    if (!photoUri) {
      Alert.alert('Photo required', 'Please add a photo of this equipment before saving.');
      return;
    }
    setSaving(true);
    try {
      const created = await createEquipment({
        name: name.trim(),
        description: description.trim() || null,
        category,
        created_by: profile.id,
      });
      try {
        const url = await uploadEquipmentPhoto(created.id, photoUri);
        await updateEquipment(created.id, { photo_url: url });
      } catch {
        Alert.alert('Failed to upload photo', 'Equipment was saved, but the photo could not be uploaded. You can add it from the detail screen.');
      }
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to add equipment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <Stack.Screen options={{ title: 'Add Equipment' }} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Add Equipment
        </Text>

        {/* Photo picker */}
        <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Photo <Text className="text-red-500">*</Text>
        </Text>
        {photoUri ? (
          <View className="mb-4">
            <Image
              source={{ uri: photoUri }}
              className="w-full h-56 rounded-xl bg-gray-200 dark:bg-gray-800"
              accessibilityLabel="Selected equipment photo"
            />
            <View className="flex-row gap-2 mt-2">
              <Pressable
                onPress={handleTakePhoto}
                className="flex-1 py-2.5 rounded-xl bg-gray-200 dark:bg-gray-700 items-center"
                accessibilityRole="button"
                accessibilityLabel="Retake photo"
              >
                <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">Retake</Text>
              </Pressable>
              <Pressable
                onPress={() => setPhotoUri(null)}
                className="flex-1 py-2.5 rounded-xl bg-gray-200 dark:bg-gray-700 items-center"
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
              >
                <Text className="text-sm font-medium text-gray-700 dark:text-gray-200">Remove</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="mb-4 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-6 items-center">
            <Ionicons name="camera-outline" size={36} color="#9CA3AF" />
            <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2 mb-4">
              A photo is required for new equipment
            </Text>
            <View className="flex-row gap-2 w-full">
              <Pressable
                onPress={handleTakePhoto}
                className="flex-1 py-3 rounded-xl bg-primary-600 items-center"
                accessibilityRole="button"
                accessibilityLabel="Take photo with camera"
              >
                <Text className="text-sm font-semibold text-white">Take Photo</Text>
              </Pressable>
              <Pressable
                onPress={handlePickFromGallery}
                className="flex-1 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 items-center"
                accessibilityRole="button"
                accessibilityLabel="Choose photo from gallery"
              >
                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">Choose from Gallery</Text>
              </Pressable>
            </View>
          </View>
        )}

        <Input
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g., Yamaha MG12XU Mixer"
        />

        <Input
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Optional description"
          multiline
          numberOfLines={3}
        />

        <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Category
        </Text>
        <View className="flex-row flex-wrap gap-2 mb-6">
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat}
              className={`px-4 py-2.5 rounded-xl ${
                category === cat
                  ? 'bg-primary-600'
                  : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
              onPress={() => setCategory(cat)}
            >
              <Text
                className={`text-sm font-medium ${
                  category === cat ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {cat}
              </Text>
            </Pressable>
          ))}
        </View>

        <Button
          title="Add Equipment"
          onPress={handleSave}
          isLoading={saving}
          disabled={!name.trim() || !photoUri}
        />

        <View className="h-4" />
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
        <View className="h-8" />
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
