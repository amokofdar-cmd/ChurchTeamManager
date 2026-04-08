import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Alert, Pressable, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useEventStore } from '../../src/stores/eventStore';
import { useAuthStore } from '../../src/stores/authStore';
import { getSkillCatalog } from '../../src/services/skills';
import { getEquipment } from '../../src/services/equipment';
import type { EventType, SkillCatalogItem, Equipment } from '../../src/types/database';

const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'service', label: 'Service' },
  { value: 'rehearsal', label: 'Rehearsal' },
  { value: 'special', label: 'Special' },
  { value: 'meeting', label: 'Meeting' },
];

export default function NewEventScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const createEnhancedEvent = useEventStore((s) => s.createEnhancedEvent);

  // Basic info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<EventType>('service');
  const [dateStr, setDateStr] = useState('');
  const [timeStr, setTimeStr] = useState('');

  // Clock-in time
  const [clockInTimeStr, setClockInTimeStr] = useState('');

  // Task selection
  const [catalogTasks, setCatalogTasks] = useState<SkillCatalogItem[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<Map<string, { notes: string }>>(new Map());

  // Equipment selection
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<Set<string>>(new Set());

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSkillCatalog().then(setCatalogTasks).catch(() => {});
  }, []);

  useEffect(() => {
    getEquipment()
      .then((items) => setEquipmentList(items.filter((e) => e.status !== 'retired')))
      .catch(() => {});
  }, []);

  const toggleTask = (taskId: string) => {
    setSelectedTasks((prev) => {
      const next = new Map(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.set(taskId, { notes: '' });
      }
      return next;
    });
  };

  const updateTaskNotes = (taskId: string, notes: string) => {
    setSelectedTasks((prev) => {
      const next = new Map(prev);
      const existing = next.get(taskId);
      if (existing) {
        next.set(taskId, { ...existing, notes });
      }
      return next;
    });
  };

  const toggleEquipment = (equipmentId: string) => {
    setSelectedEquipment((prev) => {
      const next = new Set(prev);
      if (next.has(equipmentId)) {
        next.delete(equipmentId);
      } else {
        next.add(equipmentId);
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!title.trim() || !dateStr || !timeStr || !profile) return;

    const startsAt = new Date(`${dateStr}T${timeStr}`).toISOString();

    const eventTasks = Array.from(selectedTasks.entries()).map(([catalogId, overrides], index) => {
      const catalog = catalogTasks.find((t) => t.id === catalogId);
      return {
        task_name: catalog?.name ?? '',
        description: catalog?.description ?? null,
        notes: overrides.notes || null,
        catalog_task_id: catalogId,
        sort_order: index,
      };
    });

    const eventEquipmentItems = Array.from(selectedEquipment).map((eqId) => ({
      equipment_id: eqId,
    }));

    setSaving(true);
    try {
      const event = await createEnhancedEvent(
        {
          title: title.trim(),
          description: description.trim() || null,
          event_type: eventType,
          starts_at: startsAt,
          clock_in_time: clockInTimeStr ? new Date(`${dateStr}T${clockInTimeStr}`).toISOString() : null,
          created_by: profile.id,
        },
        eventTasks,
        eventEquipmentItems
      );
      router.replace(`/event/${event.id}`);
    } catch {
      Alert.alert('Error', 'Failed to create event');
    } finally {
      setSaving(false);
    }
  };

  // Group catalog tasks by category for display
  const tasksByCategory = catalogTasks.reduce<Record<string, SkillCatalogItem[]>>((acc, task) => {
    const cat = task.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(task);
    return acc;
  }, {});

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

          {/* Basic Info */}
          <Input label="Title" value={title} onChangeText={setTitle} placeholder="e.g., Sunday Service" />
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Optional"
            multiline
            numberOfLines={2}
          />

          <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</Text>
          <View className="flex-row flex-wrap gap-2 mb-4">
            {EVENT_TYPES.map((t) => (
              <Pressable
                key={t.value}
                className={`px-4 py-2.5 rounded-xl ${
                  eventType === t.value
                    ? 'bg-primary-600'
                    : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                }`}
                onPress={() => setEventType(t.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: eventType === t.value }}
              >
                <Text
                  className={`text-sm font-medium ${
                    eventType === t.value ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {t.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Input label="Date" value={dateStr} onChangeText={setDateStr} placeholder="YYYY-MM-DD" />
          <Input label="Time" value={timeStr} onChangeText={setTimeStr} placeholder="HH:MM (24h)" />

          {/* Clock-In Time */}
          <Input
            label="Team Arrival Time"
            value={clockInTimeStr}
            onChangeText={setClockInTimeStr}
            placeholder="HH:MM (24h)"
          />
          <Text className="text-xs text-gray-500 dark:text-gray-400 mb-4 -mt-2">
            When should the team clock in? (before event start)
          </Text>

          {/* Task Selection */}
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Tasks</Text>
          {catalogTasks.length === 0 ? (
            <Text className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              No master tasks available. Add tasks in the Master Tasks screen.
            </Text>
          ) : (
            <View className="mb-4">
              {Object.entries(tasksByCategory).map(([category, tasks]) => (
                <View key={category} className="mb-3">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                    {category}
                  </Text>
                  {tasks.map((task) => {
                    const isSelected = selectedTasks.has(task.id);
                    const taskOverride = selectedTasks.get(task.id);
                    return (
                      <View key={task.id} className="mb-2">
                        <Pressable
                          className={`px-4 py-3 rounded-xl flex-row items-center justify-between min-h-[44px] ${
                            isSelected
                              ? 'bg-primary-600'
                              : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                          }`}
                          onPress={() => toggleTask(task.id)}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: isSelected }}
                        >
                          <View className="flex-1">
                            <Text
                              className={`text-sm font-medium ${
                                isSelected ? 'text-white' : 'text-gray-900 dark:text-white'
                              }`}
                            >
                              {task.name}
                            </Text>
                            {task.description ? (
                              <Text
                                className={`text-xs mt-0.5 ${
                                  isSelected ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'
                                }`}
                                numberOfLines={1}
                              >
                                {task.description}
                              </Text>
                            ) : null}
                          </View>
                          {task.estimated_duration ? (
                            <Text
                              className={`text-xs ml-2 ${
                                isSelected ? 'text-primary-100' : 'text-gray-400 dark:text-gray-500'
                              }`}
                            >
                              {task.estimated_duration}m
                            </Text>
                          ) : null}
                        </Pressable>
                        {isSelected && taskOverride !== undefined ? (
                          <View className="bg-gray-100 dark:bg-gray-700 rounded-b-xl px-4 py-2 -mt-1 border border-t-0 border-gray-200 dark:border-gray-600">
                            <TextInput
                              className="text-sm text-gray-900 dark:text-white min-h-[36px]"
                              placeholder="Notes for this event (optional)"
                              placeholderTextColor="#9ca3af"
                              value={taskOverride.notes}
                              onChangeText={(text) => updateTaskNotes(task.id, text)}
                              multiline
                            />
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          )}

          {/* Equipment Selection */}
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Equipment Needed</Text>
          {equipmentList.length === 0 ? (
            <Text className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              No equipment available in inventory.
            </Text>
          ) : (
            <View className="mb-4">
              {equipmentList.map((item) => {
                const isSelected = selectedEquipment.has(item.id);
                return (
                  <Pressable
                    key={item.id}
                    className={`px-4 py-3 rounded-xl flex-row items-center justify-between min-h-[44px] mb-2 ${
                      isSelected
                        ? 'bg-primary-600'
                        : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                    }`}
                    onPress={() => toggleEquipment(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View className="flex-1">
                      <Text
                        className={`text-sm font-medium ${
                          isSelected ? 'text-white' : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {item.name}
                      </Text>
                      <Text
                        className={`text-xs mt-0.5 ${
                          isSelected ? 'text-primary-100' : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {item.category}
                        {item.status !== 'available' ? ` · ${item.status.replace('_', ' ')}` : ''}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Text className="text-white text-base ml-2">✓</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          )}

          <Button
            title="Create Event"
            onPress={handleSave}
            isLoading={saving}
            disabled={!title.trim() || !dateStr || !timeStr}
          />
          <View className="h-4" />
          <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
          <View className="h-8" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
