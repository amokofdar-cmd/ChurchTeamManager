import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import type { DateTimePickerEvent } from '@react-native-community/datetimepicker';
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

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function NewEventScreen() {
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const profile = useAuthStore((s) => s.profile);
  const createEnhancedEvent = useEventStore((s) => s.createEnhancedEvent);

  // Basic info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<EventType>('service');

  // Date/time pickers
  const [eventDate, setEventDate] = useState<Date>(new Date());
  const [eventTime, setEventTime] = useState<Date>(new Date());
  const [clockInTime, setClockInTime] = useState<Date | null>(null);

  // Picker visibility
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showClockInPicker, setShowClockInPicker] = useState(false);

  // Task selection
  const [catalogTasks, setCatalogTasks] = useState<SkillCatalogItem[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<Map<string, { notes: string }>>(new Map());
  const [showTaskModal, setShowTaskModal] = useState(false);

  // Equipment selection
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<Set<string>>(new Set());
  const [showEquipmentModal, setShowEquipmentModal] = useState(false);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSkillCatalog().then(setCatalogTasks).catch(() => {});
  }, []);

  useEffect(() => {
    getEquipment()
      .then((items) => setEquipmentList(items.filter((e) => e.status !== 'retired')))
      .catch(() => {});
  }, []);

  // Date/time picker handlers
  const onDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setEventDate(selectedDate);
    }
  };

  const onTimeChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (selectedDate) {
      setEventTime(selectedDate);
    }
  };

  const onClockInTimeChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowClockInPicker(false);
    }
    if (selectedDate) {
      setClockInTime(selectedDate);
    }
  };

  // Task/equipment toggle handlers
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

  const removeTask = (taskId: string) => {
    setSelectedTasks((prev) => {
      const next = new Map(prev);
      next.delete(taskId);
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

  const removeEquipment = (equipmentId: string) => {
    setSelectedEquipment((prev) => {
      const next = new Set(prev);
      next.delete(equipmentId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!title.trim() || !profile) return;

    const combined = new Date(eventDate);
    combined.setHours(eventTime.getHours(), eventTime.getMinutes(), 0, 0);
    const startsAt = combined.toISOString();

    let clockInIso: string | null = null;
    if (clockInTime) {
      const clockInCombined = new Date(eventDate);
      clockInCombined.setHours(clockInTime.getHours(), clockInTime.getMinutes(), 0, 0);
      clockInIso = clockInCombined.toISOString();
    }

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
          clock_in_time: clockInIso,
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

  // Group catalog tasks by category for modal display
  const tasksByCategory = catalogTasks.reduce<Record<string, SkillCatalogItem[]>>((acc, task) => {
    const cat = task.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(task);
    return acc;
  }, {});

  const pickerTextColor = isDark ? '#fff' : '#111827';
  const pickerBg = isDark
    ? 'bg-gray-800 border-gray-700'
    : 'bg-white border-gray-200';

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <Stack.Screen options={{ title: 'Create Event' }} />
      {/* Sticky Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <Pressable
          onPress={() => router.back()}
          className="w-11 h-11 items-center justify-center rounded-full"
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color={isDark ? '#fff' : '#111'} />
        </Pressable>
        <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
          Create Event
        </Text>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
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

          {/* Date Picker */}
          <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date</Text>
          <Pressable
            className={`px-4 py-3 rounded-xl border min-h-[48px] justify-center mb-4 ${pickerBg}`}
            onPress={() => setShowDatePicker(true)}
            accessibilityRole="button"
            accessibilityLabel={`Select date, currently ${formatDate(eventDate)}`}
          >
            <Text style={{ color: pickerTextColor }} className="text-base">
              {formatDate(eventDate)}
            </Text>
          </Pressable>
          {showDatePicker && (
            <View className="mb-4">
              <DateTimePicker
                value={eventDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={onDateChange}
                themeVariant={isDark ? 'dark' : 'light'}
              />
              {Platform.OS === 'ios' && (
                <Pressable
                  className="self-end mt-2 px-4 py-2"
                  onPress={() => setShowDatePicker(false)}
                  accessibilityRole="button"
                >
                  <Text className="text-primary-600 font-semibold">Done</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Time Picker */}
          <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time</Text>
          <Pressable
            className={`px-4 py-3 rounded-xl border min-h-[48px] justify-center mb-4 ${pickerBg}`}
            onPress={() => setShowTimePicker(true)}
            accessibilityRole="button"
            accessibilityLabel={`Select time, currently ${formatTime(eventTime)}`}
          >
            <Text style={{ color: pickerTextColor }} className="text-base">
              {formatTime(eventTime)}
            </Text>
          </Pressable>
          {showTimePicker && (
            <View className="mb-4">
              <DateTimePicker
                value={eventTime}
                mode="time"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={onTimeChange}
                themeVariant={isDark ? 'dark' : 'light'}
              />
              {Platform.OS === 'ios' && (
                <Pressable
                  className="self-end mt-2 px-4 py-2"
                  onPress={() => setShowTimePicker(false)}
                  accessibilityRole="button"
                >
                  <Text className="text-primary-600 font-semibold">Done</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Clock-In Time Picker */}
          <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Team Arrival Time
          </Text>
          <Pressable
            className={`px-4 py-3 rounded-xl border min-h-[48px] justify-center mb-1 ${pickerBg}`}
            onPress={() => {
              if (!clockInTime) {
                setClockInTime(new Date());
              }
              setShowClockInPicker(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={
              clockInTime
                ? `Select arrival time, currently ${formatTime(clockInTime)}`
                : 'Set team arrival time'
            }
          >
            <Text
              style={{ color: clockInTime ? pickerTextColor : '#9ca3af' }}
              className="text-base"
            >
              {clockInTime ? formatTime(clockInTime) : 'Tap to set arrival time'}
            </Text>
          </Pressable>
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-xs text-gray-500 dark:text-gray-400">
              When should the team clock in? (before event start)
            </Text>
            {clockInTime && (
              <Pressable
                onPress={() => {
                  setClockInTime(null);
                  setShowClockInPicker(false);
                }}
                className="px-2 py-1"
                accessibilityRole="button"
                accessibilityLabel="Clear arrival time"
              >
                <Text className="text-xs text-red-500">Clear</Text>
              </Pressable>
            )}
          </View>
          {showClockInPicker && clockInTime && (
            <View className="mb-4">
              <DateTimePicker
                value={clockInTime}
                mode="time"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={onClockInTimeChange}
                themeVariant={isDark ? 'dark' : 'light'}
              />
              {Platform.OS === 'ios' && (
                <Pressable
                  className="self-end mt-2 px-4 py-2"
                  onPress={() => setShowClockInPicker(false)}
                  accessibilityRole="button"
                >
                  <Text className="text-primary-600 font-semibold">Done</Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Tasks Section */}
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">Tasks</Text>
            <Pressable
              className="flex-row items-center px-3 py-2 rounded-lg bg-primary-600 min-h-[44px]"
              onPress={() => setShowTaskModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Add Tasks"
            >
              <Ionicons name="add" size={18} color="#fff" />
              <Text className="text-white text-sm font-medium ml-1">Add Tasks</Text>
            </Pressable>
          </View>
          {selectedTasks.size === 0 ? (
            <View className={`px-4 py-6 rounded-xl border mb-4 items-center ${pickerBg}`}>
              <Ionicons name="list-outline" size={32} color="#9ca3af" />
              <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                No tasks selected yet.{'\n'}Tap + to add from master list.
              </Text>
            </View>
          ) : (
            <View className="mb-4">
              {Array.from(selectedTasks.entries()).map(([taskId]) => {
                const task = catalogTasks.find((t) => t.id === taskId);
                if (!task) return null;
                return (
                  <View
                    key={taskId}
                    className={`flex-row items-center px-4 py-3 rounded-xl border mb-2 ${pickerBg}`}
                  >
                    <View className="flex-1">
                      <Text className="text-sm font-medium text-gray-900 dark:text-white">
                        {task.name}
                      </Text>
                      {task.description ? (
                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5" numberOfLines={1}>
                          {task.description}
                        </Text>
                      ) : null}
                    </View>
                    <Pressable
                      onPress={() => removeTask(taskId)}
                      className="w-8 h-8 items-center justify-center ml-2"
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${task.name}`}
                    >
                      <Ionicons name="close-circle" size={22} color="#ef4444" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          {/* Equipment Section */}
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Equipment Needed
            </Text>
            <Pressable
              className="flex-row items-center px-3 py-2 rounded-lg bg-primary-600 min-h-[44px]"
              onPress={() => setShowEquipmentModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Add Equipment"
            >
              <Ionicons name="add" size={18} color="#fff" />
              <Text className="text-white text-sm font-medium ml-1">Add Equipment</Text>
            </Pressable>
          </View>
          {selectedEquipment.size === 0 ? (
            <View className={`px-4 py-6 rounded-xl border mb-4 items-center ${pickerBg}`}>
              <Ionicons name="cube-outline" size={32} color="#9ca3af" />
              <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                No equipment selected yet.{'\n'}Tap + to add from inventory.
              </Text>
            </View>
          ) : (
            <View className="mb-4">
              {Array.from(selectedEquipment).map((eqId) => {
                const item = equipmentList.find((e) => e.id === eqId);
                if (!item) return null;
                return (
                  <View
                    key={eqId}
                    className={`flex-row items-center px-4 py-3 rounded-xl border mb-2 ${pickerBg}`}
                  >
                    <View className="flex-1">
                      <Text className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.name}
                      </Text>
                      <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.category}
                        {item.status !== 'available' ? ` · ${item.status.replace('_', ' ')}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => removeEquipment(eqId)}
                      className="w-8 h-8 items-center justify-center ml-2"
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.name}`}
                    >
                      <Ionicons name="close-circle" size={22} color="#ef4444" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          <Button
            title="Create Event"
            onPress={handleSave}
            isLoading={saving}
            disabled={!title.trim()}
          />
          <View className="h-4" />
          <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
          <View className="h-8" />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Task Selection Modal */}
      <Modal
        visible={showTaskModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTaskModal(false)}
      >
        <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Select Tasks
            </Text>
            <Pressable
              onPress={() => setShowTaskModal(false)}
              className="w-11 h-11 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Close task selection"
            >
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#111'} />
            </Pressable>
          </View>
          <ScrollView className="flex-1 px-4 pt-4">
            {catalogTasks.length === 0 ? (
              <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-8">
                No master tasks available.{'\n'}Add tasks in the Master Tasks screen.
              </Text>
            ) : (
              Object.entries(tasksByCategory).map(([category, tasks]) => (
                <View key={category} className="mb-4">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                    {category}
                  </Text>
                  {tasks.map((task) => {
                    const isSelected = selectedTasks.has(task.id);
                    return (
                      <Pressable
                        key={task.id}
                        className={`px-4 py-3 rounded-xl flex-row items-center justify-between min-h-[44px] mb-2 ${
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
                        <View className="flex-row items-center ml-2">
                          {task.estimated_duration ? (
                            <Text
                              className={`text-xs mr-2 ${
                                isSelected ? 'text-primary-100' : 'text-gray-400 dark:text-gray-500'
                              }`}
                            >
                              {task.estimated_duration}m
                            </Text>
                          ) : null}
                          {isSelected ? (
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                          ) : (
                            <Ionicons name="ellipse-outline" size={20} color="#9ca3af" />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ))
            )}
            <View className="h-8" />
          </ScrollView>
          <View className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <Button
              title={`Done (${selectedTasks.size} selected)`}
              onPress={() => setShowTaskModal(false)}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* Equipment Selection Modal */}
      <Modal
        visible={showEquipmentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowEquipmentModal(false)}
      >
        <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Select Equipment
            </Text>
            <Pressable
              onPress={() => setShowEquipmentModal(false)}
              className="w-11 h-11 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Close equipment selection"
            >
              <Ionicons name="close" size={24} color={isDark ? '#fff' : '#111'} />
            </Pressable>
          </View>
          <ScrollView className="flex-1 px-4 pt-4">
            {equipmentList.length === 0 ? (
              <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-8">
                No equipment available in inventory.
              </Text>
            ) : (
              equipmentList.map((item) => {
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
                      <Ionicons name="checkmark-circle" size={20} color="#fff" />
                    ) : (
                      <Ionicons name="ellipse-outline" size={20} color="#9ca3af" />
                    )}
                  </Pressable>
                );
              })
            )}
            <View className="h-8" />
          </ScrollView>
          <View className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
            <Button
              title={`Done (${selectedEquipment.size} selected)`}
              onPress={() => setShowEquipmentModal(false)}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
