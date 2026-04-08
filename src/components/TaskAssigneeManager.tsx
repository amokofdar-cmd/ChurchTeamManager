import { useState } from 'react';
import { View, Text, Pressable, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TaskAssignment, Profile } from '../types/database';

interface TaskAssigneeManagerProps {
  taskId: string;
  taskTitle: string;
  currentAssignees: TaskAssignment[];
  availableMembers: Profile[];
  onAdd: (userId: string) => void;
  onRemove: (userId: string) => void;
}

export function TaskAssigneeManager({
  taskTitle,
  currentAssignees,
  availableMembers,
  onAdd,
  onRemove,
}: TaskAssigneeManagerProps) {
  const [showPicker, setShowPicker] = useState(false);

  const assignedUserIds = new Set(currentAssignees.map((a) => a.user_id));
  const unassignedMembers = availableMembers.filter((m) => !assignedUserIds.has(m.id));

  return (
    <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3 border border-gray-100 dark:border-gray-700">
      <Text className="text-base font-semibold text-gray-900 dark:text-white mb-2">{taskTitle}</Text>

      {/* Current assignees */}
      {currentAssignees.length === 0 ? (
        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-2">No one assigned yet</Text>
      ) : (
        <View className="mb-2 gap-1">
          {currentAssignees.map((a) => (
            <View key={a.user_id} className="flex-row items-center justify-between py-1.5 px-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <View className="flex-row items-center flex-1">
                <View className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900 items-center justify-center mr-2">
                  <Text className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {(a.user?.full_name ?? '?').charAt(0)}
                  </Text>
                </View>
                <Text className="text-sm text-gray-900 dark:text-white">
                  {a.user?.full_name ?? 'Unknown'}
                </Text>
              </View>
              <Pressable
                onPress={() => onRemove(a.user_id)}
                className="min-w-[44px] min-h-[44px] items-center justify-center"
                accessibilityLabel={`Remove ${a.user?.full_name ?? 'assignee'}`}
              >
                <Ionicons name="close-circle" size={22} color="#EF4444" />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* Add assignee button */}
      <Pressable
        onPress={() => setShowPicker(true)}
        className="flex-row items-center justify-center py-2.5 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 min-h-[44px]"
      >
        <Ionicons name="add-circle-outline" size={20} color="#4F46E5" />
        <Text className="text-sm text-indigo-600 dark:text-indigo-400 ml-1.5 font-medium">
          Add Assignee
        </Text>
      </Pressable>

      {/* Member picker modal */}
      <Modal visible={showPicker} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white dark:bg-gray-800 rounded-t-2xl max-h-[60%]">
            <View className="flex-row items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                Add Assignee
              </Text>
              <Pressable
                onPress={() => setShowPicker(false)}
                className="min-w-[44px] min-h-[44px] items-center justify-center"
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </Pressable>
            </View>

            {unassignedMembers.length === 0 ? (
              <View className="p-8 items-center">
                <Text className="text-gray-500 dark:text-gray-400">All members are already assigned</Text>
              </View>
            ) : (
              <FlatList
                data={unassignedMembers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      onAdd(item.id);
                      setShowPicker(false);
                    }}
                    className="flex-row items-center px-4 py-3 border-b border-gray-100 dark:border-gray-700 min-h-[52px] active:bg-gray-50 dark:active:bg-gray-700"
                  >
                    <View className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-600 items-center justify-center mr-3">
                      <Text className="text-sm font-bold text-gray-600 dark:text-gray-300">
                        {item.full_name.charAt(0)}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-base text-gray-900 dark:text-white">{item.full_name}</Text>
                      <Text className="text-xs text-gray-500 dark:text-gray-400 capitalize">{item.role}</Text>
                    </View>
                    <Ionicons name="add" size={22} color="#4F46E5" />
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
