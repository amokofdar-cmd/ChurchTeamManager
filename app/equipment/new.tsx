import { useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useEquipmentStore } from '../../src/stores/equipmentStore';
import { useAuthStore } from '../../src/stores/authStore';
import type { EquipmentCategory } from '../../src/types/database';
import { Pressable } from 'react-native';

const CATEGORIES: EquipmentCategory[] = ['Audio', 'Visual', 'Lighting', 'Furniture', 'Cables', 'Other'];

export default function NewEquipmentScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const createEquipment = useEquipmentStore((s) => s.createEquipment);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('Audio');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !profile) return;
    setSaving(true);
    try {
      await createEquipment({
        name: name.trim(),
        description: description.trim() || null,
        category,
        created_by: profile.id,
      });
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to add equipment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Add Equipment
        </Text>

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
          disabled={!name.trim()}
        />

        <View className="h-4" />
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
        <View className="h-8" />
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
