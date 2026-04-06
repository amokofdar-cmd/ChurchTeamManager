import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert, ActivityIndicator, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEventStore } from '../../src/stores/eventStore';
import { useAuthStore } from '../../src/stores/authStore';
import { subscribeToClockIns, subscribeToTasks } from '../../src/services/events';
import { supabase } from '../../src/services/supabase';
import { Button } from '../../src/components/Button';
import { Input } from '../../src/components/Input';
import { SelfieCamera } from '../../src/components/SelfieCamera';
import { usePhotoCapture } from '../../src/hooks/usePhotoCapture';
import { uploadClockInSelfie } from '../../src/services/storage';
import type { Task, ClockIn } from '../../src/types/database';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAuthStore((s) => s.profile);
  const {
    selectedEvent, isLoading, fetchEventById,
    clockIns, fetchClockIns, clockIn, addRealtimeClockIn,
    tasks, fetchTasks, createTask, completeTask, updateRealtimeTask,
    updateEventStatus,
  } = useEventStore();
  const isAdminOrLead = profile?.role === 'admin' || profile?.role === 'lead';

  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { photo, isCapturing, takeSelfie, pickFromGallery, clearPhoto } = usePhotoCapture();

  useEffect(() => {
    if (!id) return;
    fetchEventById(id);
    fetchClockIns(id);
    fetchTasks(id);

    const clockInChannel = subscribeToClockIns(id, addRealtimeClockIn);
    const taskChannel = subscribeToTasks(id, updateRealtimeTask);

    return () => {
      supabase.removeChannel(clockInChannel);
      supabase.removeChannel(taskChannel);
    };
  }, [id]);

  const isClocked = clockIns.some((c) => c.user_id === profile?.id);

  const handleClockIn = () => {
    if (!profile || !id) return;
    setShowCamera(true);
  };

  const handleSelfieAccept = async (uri: string, base64: string) => {
    if (!profile || !id) return;
    setIsUploading(true);
    try {
      const selfieUrl = await uploadClockInSelfie(id, profile.id, base64);
      await clockIn(id, profile.id, selfieUrl);
      setShowCamera(false);
      clearPhoto();
    } catch {
      Alert.alert('Error', 'Failed to clock in. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCameraCancel = () => {
    setShowCamera(false);
    clearPhoto();
  };

  const handleCompleteTask = (task: Task) => {
    if (!profile) return;
    const onBehalf = task.assigned_to !== profile.id;
    if (onBehalf && !isAdminOrLead) return;

    Alert.alert(
      'Complete Task',
      onBehalf
        ? `Complete "${task.title}" on behalf of the assigned member?`
        : `Mark "${task.title}" as completed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: () => completeTask(task.id, profile.id, onBehalf),
        },
      ]
    );
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim() || !id) return;
    try {
      await createTask({ event_id: id, title: newTaskTitle.trim(), sort_order: tasks.length });
      setNewTaskTitle('');
      setShowAddTask(false);
    } catch {
      Alert.alert('Error', 'Failed to add task');
    }
  };

  if (isLoading || !selectedEvent) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#4F46E5" />
      </SafeAreaView>
    );
  }

  const date = new Date(selectedEvent.starts_at);
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
        {/* Event Header */}
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">{selectedEvent.title}</Text>
        <Text className="text-base text-gray-500 dark:text-gray-400 mt-1">
          {date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          {' at '}
          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>

        {/* Status + Actions */}
        <View className="flex-row items-center gap-3 mt-4 mb-6">
          {selectedEvent.status === 'upcoming' && isAdminOrLead ? (
            <Button title="Start Event" onPress={() => updateEventStatus(selectedEvent.id, 'active')} />
          ) : null}
          {selectedEvent.status === 'active' && isAdminOrLead ? (
            <Button title="Complete Event" variant="secondary" onPress={() => updateEventStatus(selectedEvent.id, 'completed')} />
          ) : null}
        </View>

        {/* Clock-In Section */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Attendance ({clockIns.length})
            </Text>
            {!isClocked && selectedEvent.status === 'active' ? (
              <Button title="Clock In" onPress={handleClockIn} />
            ) : isClocked ? (
              <View className="flex-row items-center">
                <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                <Text className="text-sm text-green-600 dark:text-green-400 ml-1">Clocked In</Text>
              </View>
            ) : null}
          </View>

          {clockIns.length === 0 ? (
            <Text className="text-gray-500 dark:text-gray-400">No one has clocked in yet.</Text>
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {clockIns.map((c) => (
                <View key={c.id} className="items-center">
                  <View className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 items-center justify-center">
                    <Text className="text-sm font-bold text-green-700 dark:text-green-300">
                      {(c.user?.full_name ?? '?').charAt(0)}
                    </Text>
                  </View>
                  <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {(c.user?.full_name ?? 'Unknown').split(' ')[0]}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Tasks Section */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold text-gray-900 dark:text-white">
              Tasks ({completedTasks}/{tasks.length})
            </Text>
            {isAdminOrLead ? (
              <Pressable onPress={() => setShowAddTask(!showAddTask)} className="min-w-[44px] min-h-[44px] items-center justify-center">
                <Ionicons name={showAddTask ? 'close' : 'add-circle'} size={24} color="#4F46E5" />
              </Pressable>
            ) : null}
          </View>

          {showAddTask ? (
            <View className="mb-3">
              <Input label="Task Title" value={newTaskTitle} onChangeText={setNewTaskTitle} placeholder="e.g., Set up projector" />
              <Button title="Add Task" onPress={handleAddTask} disabled={!newTaskTitle.trim()} />
            </View>
          ) : null}

          {tasks.length === 0 ? (
            <Text className="text-gray-500 dark:text-gray-400">
              No tasks yet. {isAdminOrLead ? 'Add tasks to track setup progress.' : ''}
            </Text>
          ) : (
            tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                canComplete={
                  task.status !== 'completed' &&
                  (task.assigned_to === profile?.id || isAdminOrLead)
                }
                onComplete={() => handleCompleteTask(task)}
                isOnBehalf={task.assigned_to !== profile?.id}
              />
            ))
          )}
        </View>
        <View className="h-8" />
      </ScrollView>
      </KeyboardAvoidingView>

      {showCamera ? (
        <SelfieCamera
          onAccept={handleSelfieAccept}
          onCancel={handleCameraCancel}
          photoUri={photo?.uri ?? null}
          isCapturing={isCapturing || isUploading}
          onCapture={takeSelfie}
          onPickGallery={pickFromGallery}
          onRetake={clearPhoto}
          base64={photo?.base64 ?? null}
        />
      ) : null}
    </SafeAreaView>
  );
}

function TaskRow({ task, canComplete, onComplete, isOnBehalf }: {
  task: Task;
  canComplete: boolean;
  onComplete: () => void;
  isOnBehalf: boolean;
}) {
  const isCompleted = task.status === 'completed';
  return (
    <Pressable
      className={`flex-row items-center p-3 rounded-lg mb-2 ${
        isCompleted ? 'bg-green-50 dark:bg-green-900/20' : 'bg-gray-50 dark:bg-gray-700/50'
      }`}
      onPress={canComplete ? onComplete : undefined}
      disabled={!canComplete}
      accessibilityLabel={`${task.title}, ${task.status}`}
    >
      <View className="mr-3">
        {isCompleted ? (
          <Ionicons name="checkmark-circle" size={24} color="#10B981" />
        ) : (
          <Ionicons name="ellipse-outline" size={24} color="#9CA3AF" />
        )}
      </View>
      <View className="flex-1">
        <Text className={`text-base ${isCompleted ? 'text-gray-500 dark:text-gray-400 line-through' : 'text-gray-900 dark:text-white'}`}>
          {task.title}
        </Text>
        {task.assigned_user ? (
          <Text className="text-xs text-gray-400 dark:text-gray-500">
            Assigned to {task.assigned_user.full_name}
          </Text>
        ) : null}
        {isCompleted && task.completed_on_behalf ? (
          <Text className="text-xs text-amber-500">Completed on behalf</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
