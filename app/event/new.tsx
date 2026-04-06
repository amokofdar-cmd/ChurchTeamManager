import { useState } from 'react';
import { View, Text, ScrollView, Alert, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useEventStore } from '../../src/stores/eventStore';
import { useAuthStore } from '../../src/stores/authStore';
import type { EventType } from '../../src/types/database';

const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'service', label: 'Service' },
  { value: 'rehearsal', label: 'Rehearsal' },
  { value: 'special', label: 'Special' },
  { value: 'meeting', label: 'Meeting' },
];

export default function NewEventScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const createEvent = useEventStore((s) => s.createEvent);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<EventType>('service');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !dateStr || !timeStr || !profile) return;

    const startsAt = new Date(`${dateStr}T${timeStr}`).toISOString();

    setSaving(true);
    try {
      const event = await createEvent({
        title: title.trim(),
        description: description.trim() || null,
        event_type: eventType,
        starts_at: startsAt,
        created_by: profile.id,
      });
      router.replace(`/event/${event.id}`);
    } catch {
      Alert.alert('Error', 'Failed to create event');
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
          Create Event
        </Text>

        <Input label="Title" value={title} onChangeText={setTitle} placeholder="e.g., Sunday Service" />
        <Input label="Description" value={description} onChangeText={setDescription} placeholder="Optional" multiline numberOfLines={2} />

        <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</Text>
        <View className="flex-row flex-wrap gap-2 mb-4">
          {EVENT_TYPES.map((t) => (
            <Pressable
              key={t.value}
              className={`px-4 py-2.5 rounded-xl ${
                eventType === t.value ? 'bg-primary-600' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
              onPress={() => setEventType(t.value)}
            >
              <Text className={`text-sm font-medium ${eventType === t.value ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Input label="Date" value={dateStr} onChangeText={setDateStr} placeholder="YYYY-MM-DD" />
        <Input label="Time" value={timeStr} onChangeText={setTimeStr} placeholder="HH:MM (24h)" />

        <Button title="Create Event" onPress={handleSave} isLoading={saving} disabled={!title.trim() || !dateStr || !timeStr} />
        <View className="h-4" />
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
        <View className="h-8" />
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
