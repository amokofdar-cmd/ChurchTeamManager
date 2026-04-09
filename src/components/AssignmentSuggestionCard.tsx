import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AssignmentSuggestion } from '../services/assignmentEngine';
import type { Proficiency } from '../types/database';

interface AssignmentSuggestionCardProps {
  suggestion: AssignmentSuggestion;
  onAccept: (taskId: string, userId: string) => void;
  onOverride: (taskId: string) => void;
}

function proficiencyBadge(p: Proficiency) {
  const colors: Record<Proficiency, { bg: string; text: string; label: string }> = {
    can_do: { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-700 dark:text-green-300', label: 'Can Do' },
    can_help: { bg: 'bg-yellow-100 dark:bg-yellow-900', text: 'text-yellow-700 dark:text-yellow-300', label: 'Can Help' },
    cant_do: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-400', label: "Can't Do" },
  };
  const c = colors[p];
  return (
    <View className={`px-2 py-0.5 rounded-full ${c.bg}`}>
      <Text className={`text-xs font-medium ${c.text}`}>{c.label}</Text>
    </View>
  );
}

export function AssignmentSuggestionCard({ suggestion, onAccept, onOverride }: AssignmentSuggestionCardProps) {
  const { task, candidates, topPick, isSkillGap } = suggestion;

  return (
    <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3 border border-gray-100 dark:border-gray-700">
      {/* Task header */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-1 mr-2">
          <Text className="text-base font-semibold text-gray-900 dark:text-white">{task.title}</Text>
          {task.required_skill ? (
            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Requires: {task.required_skill}
            </Text>
          ) : null}
        </View>
        {task.execution_mode === 'sequential' ? (
          <View className="bg-blue-100 dark:bg-blue-900 px-2 py-0.5 rounded">
            <Text className="text-xs text-blue-700 dark:text-blue-300">Sequential</Text>
          </View>
        ) : null}
      </View>

      {/* Skill gap warning */}
      {isSkillGap ? (
        <View className="bg-red-50 dark:bg-red-900/30 rounded-lg p-3 mb-2 flex-row items-center">
          <Ionicons name="warning" size={18} color="#EF4444" />
          <Text className="text-sm text-red-700 dark:text-red-300 ml-2 flex-1">
            No one available can do this task
          </Text>
        </View>
      ) : null}

      {/* Top pick */}
      {topPick ? (
        <View className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg p-3 mb-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              <View className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-800 items-center justify-center mr-2">
                <Text className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
                  {topPick.profile.full_name.charAt(0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                  {topPick.profile.full_name}
                </Text>
                <View className="flex-row items-center gap-2 mt-0.5">
                  {proficiencyBadge(topPick.proficiency)}
                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    Load: {topPick.currentLoad} tasks
                  </Text>
                </View>
              </View>
            </View>
            <Pressable
              onPress={() => onAccept(task.id, topPick.userId)}
              className="bg-indigo-600 px-4 py-2 rounded-lg min-w-[44px] min-h-[44px] items-center justify-center"
            >
              <Text className="text-white font-medium text-sm">Accept</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Other candidates */}
      {candidates.length > 1 ? (
        <View className="mb-2">
          <Text className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            Other candidates ({candidates.length - 1})
          </Text>
          {candidates.slice(1, 4).map((c) => (
            <Pressable
              key={c.userId}
              onPress={() => onAccept(task.id, c.userId)}
              className="flex-row items-center py-2 px-2 rounded-lg active:bg-gray-50 dark:active:bg-gray-700 min-h-[44px]"
            >
              <View className="w-6 h-6 rounded-full bg-gray-200 dark:bg-gray-600 items-center justify-center mr-2">
                <Text className="text-xs font-bold text-gray-600 dark:text-gray-300">
                  {c.profile.full_name.charAt(0)}
                </Text>
              </View>
              <Text className="text-sm text-gray-700 dark:text-gray-300 flex-1">
                {c.profile.full_name}
              </Text>
              {proficiencyBadge(c.proficiency)}
              <Text className="text-xs text-gray-400 ml-2">Score: {c.score}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {/* Override button */}
      <Pressable
        onPress={() => onOverride(task.id)}
        className="flex-row items-center justify-center py-2 rounded-lg bg-gray-100 dark:bg-gray-700 min-h-[44px]"
      >
        <Ionicons name="people" size={16} color="#6B7280" />
        <Text className="text-sm text-gray-600 dark:text-gray-400 ml-1.5 font-medium">
          Manage Assignees
        </Text>
      </Pressable>
    </View>
  );
}
