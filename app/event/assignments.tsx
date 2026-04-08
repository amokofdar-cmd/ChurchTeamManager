import { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { useAssignmentEngine } from '../../src/hooks/useAssignmentEngine';
import { AssignmentSuggestionCard } from '../../src/components/AssignmentSuggestionCard';
import { TaskAssigneeManager } from '../../src/components/TaskAssigneeManager';
import { TaskOrderingEditor } from '../../src/components/TaskOrderingEditor';
import { assignUserToTask, removeAssignment } from '../../src/services/taskAssignments';
import { updateTask } from '../../src/services/events';
import type { ExecutionMode, TaskAssignment } from '../../src/types/database';

export default function AssignmentsScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const profile = useAuthStore((s) => s.profile);
  const isAdminOrLead = profile?.role === 'admin' || profile?.role === 'lead';

  const {
    suggestions, tasks, assignments, allProfiles,
    loading, error, refetch,
  } = useAssignmentEngine(eventId ?? '');

  const [activeAssigneeTaskId, setActiveAssigneeTaskId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    refetch();
    setRefreshing(false);
  };

  const handleAccept = async (taskId: string, userId: string) => {
    try {
      await assignUserToTask({ task_id: taskId, user_id: userId });
      refetch();
    } catch {
      Alert.alert('Error', 'Failed to assign task');
    }
  };

  const handleAddAssignee = async (taskId: string, userId: string) => {
    try {
      await assignUserToTask({ task_id: taskId, user_id: userId });
      refetch();
    } catch {
      Alert.alert('Error', 'Failed to add assignee');
    }
  };

  const handleRemoveAssignee = async (taskId: string, userId: string) => {
    try {
      await removeAssignment(taskId, userId);
      refetch();
    } catch {
      Alert.alert('Error', 'Failed to remove assignee');
    }
  };

  const handleUpdateOrdering = async (taskId: string, mode: ExecutionMode, dependsOn: string[]) => {
    try {
      await updateTask(taskId, { execution_mode: mode, depends_on: dependsOn });
      refetch();
    } catch {
      Alert.alert('Error', 'Failed to update task ordering');
    }
  };

  if (!eventId) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <Text className="text-gray-500 dark:text-gray-400">No event selected</Text>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text className="text-gray-500 dark:text-gray-400 mt-2">Loading assignments...</Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center px-4">
        <Ionicons name="alert-circle" size={48} color="#EF4444" />
        <Text className="text-red-600 dark:text-red-400 mt-2 text-center">{error}</Text>
        <Pressable
          onPress={refetch}
          className="mt-4 bg-indigo-600 px-6 py-3 rounded-xl min-h-[48px] items-center justify-center"
        >
          <Text className="text-white font-semibold">Retry</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Build per-task assignment map
  const taskAssignmentMap = new Map<string, TaskAssignment[]>();
  for (const a of assignments) {
    const list = taskAssignmentMap.get(a.task_id) ?? [];
    list.push(a);
    taskAssignmentMap.set(a.task_id, list);
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView
        className="flex-1 px-4 pt-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {/* Task Ordering Section (admin/lead only) */}
        {isAdminOrLead && tasks.length > 0 ? (
          <View className="mb-6">
            <View className="flex-row items-center mb-3">
              <Ionicons name="git-compare" size={20} color="#4F46E5" />
              <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
                Task Ordering
              </Text>
            </View>
            <TaskOrderingEditor tasks={tasks} onUpdateOrdering={handleUpdateOrdering} />
          </View>
        ) : null}

        {/* Suggested Assignments */}
        <View className="mb-6">
          <View className="flex-row items-center mb-3">
            <Ionicons name="bulb" size={20} color="#F59E0B" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Suggested Assignments
            </Text>
          </View>
          {suggestions.length === 0 ? (
            <View className="bg-white dark:bg-gray-800 rounded-xl p-6 items-center">
              <Text className="text-gray-500 dark:text-gray-400 text-center">
                No tasks need assignment. Add tasks to the event or wait for team members to clock in.
              </Text>
            </View>
          ) : (
            suggestions.map((s) => (
              <AssignmentSuggestionCard
                key={s.task.id}
                suggestion={s}
                onAccept={isAdminOrLead ? handleAccept : () => {}}
                onOverride={isAdminOrLead ? (taskId) => setActiveAssigneeTaskId(taskId) : () => {}}
              />
            ))
          )}
        </View>

        {/* Current Assignments (admin/lead can manage) */}
        <View className="mb-6">
          <View className="flex-row items-center mb-3">
            <Ionicons name="people" size={20} color="#10B981" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Current Assignments
            </Text>
          </View>
          {tasks.length === 0 ? (
            <View className="bg-white dark:bg-gray-800 rounded-xl p-6 items-center">
              <Text className="text-gray-500 dark:text-gray-400">No tasks for this event</Text>
            </View>
          ) : (
            tasks
              .filter((t) => t.status !== 'completed' && t.status !== 'skipped')
              .map((t) => {
                const taskAssignees = taskAssignmentMap.get(t.id) ?? [];
                const isExpanded = activeAssigneeTaskId === t.id;

                if (!isAdminOrLead) {
                  // Read-only view for members
                  return (
                    <View key={t.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-2 border border-gray-100 dark:border-gray-700">
                      <Text className="text-sm font-medium text-gray-900 dark:text-white">{t.title}</Text>
                      {taskAssignees.length > 0 ? (
                        <View className="flex-row flex-wrap gap-1 mt-1.5">
                          {taskAssignees.map((a) => (
                            <View key={a.user_id} className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                              <Text className="text-xs text-gray-600 dark:text-gray-400">
                                {a.user?.full_name ?? 'Unknown'}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : (
                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">Unassigned</Text>
                      )}
                    </View>
                  );
                }

                return isExpanded ? (
                  <View key={t.id}>
                    <TaskAssigneeManager
                      taskId={t.id}
                      taskTitle={t.title}
                      currentAssignees={taskAssignees}
                      availableMembers={allProfiles}
                      onAdd={(userId) => handleAddAssignee(t.id, userId)}
                      onRemove={(userId) => handleRemoveAssignee(t.id, userId)}
                    />
                    <Pressable
                      onPress={() => setActiveAssigneeTaskId(null)}
                      className="items-center py-1 mb-2"
                    >
                      <Text className="text-xs text-gray-500 dark:text-gray-400">Collapse</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    key={t.id}
                    onPress={() => setActiveAssigneeTaskId(t.id)}
                    className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-2 border border-gray-100 dark:border-gray-700 min-h-[48px]"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1 mr-2">
                        <Text className="text-sm font-medium text-gray-900 dark:text-white">{t.title}</Text>
                        {taskAssignees.length > 0 ? (
                          <View className="flex-row flex-wrap gap-1 mt-1">
                            {taskAssignees.map((a) => (
                              <View key={a.user_id} className="bg-indigo-100 dark:bg-indigo-900 px-2 py-0.5 rounded-full">
                                <Text className="text-xs text-indigo-700 dark:text-indigo-300">
                                  {a.user?.full_name ?? 'Unknown'}
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Tap to assign</Text>
                        )}
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
                    </View>
                  </Pressable>
                );
              })
          )}
        </View>

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
