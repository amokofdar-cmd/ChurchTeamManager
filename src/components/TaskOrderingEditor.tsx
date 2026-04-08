import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Task, ExecutionMode } from '../types/database';

interface TaskOrderingEditorProps {
  tasks: Task[];
  onUpdateOrdering: (taskId: string, mode: ExecutionMode, dependsOn: string[]) => void;
}

export function TaskOrderingEditor({ tasks, onUpdateOrdering }: TaskOrderingEditorProps) {
  return (
    <View>
      {tasks.map((task) => {
        const isSequential = task.execution_mode === 'sequential';
        const otherTasks = tasks.filter((t) => t.id !== task.id);

        return (
          <View
            key={task.id}
            className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-2 border border-gray-100 dark:border-gray-700"
          >
            {/* Task title + mode toggle */}
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center flex-1 mr-2">
                <Ionicons
                  name={isSequential ? 'arrow-forward' : 'git-compare'}
                  size={18}
                  color={isSequential ? '#3B82F6' : '#10B981'}
                />
                <Text className="text-sm font-medium text-gray-900 dark:text-white ml-2 flex-1" numberOfLines={1}>
                  {task.title}
                </Text>
              </View>

              {/* Mode toggle */}
              <View className="flex-row bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                <Pressable
                  onPress={() => onUpdateOrdering(task.id, 'parallel', [])}
                  className={`px-3 py-1.5 min-h-[36px] items-center justify-center ${
                    !isSequential ? 'bg-green-500' : ''
                  }`}
                >
                  <Text className={`text-xs font-medium ${!isSequential ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                    Parallel
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onUpdateOrdering(task.id, 'sequential', task.depends_on)}
                  className={`px-3 py-1.5 min-h-[36px] items-center justify-center ${
                    isSequential ? 'bg-blue-500' : ''
                  }`}
                >
                  <Text className={`text-xs font-medium ${isSequential ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                    Sequential
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Dependency selector (only when sequential) */}
            {isSequential ? (
              <View className="mt-1">
                <Text className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">Depends on:</Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {otherTasks.map((dep) => {
                    const isSelected = task.depends_on.includes(dep.id);
                    return (
                      <Pressable
                        key={dep.id}
                        onPress={() => {
                          const newDeps = isSelected
                            ? task.depends_on.filter((d) => d !== dep.id)
                            : [...task.depends_on, dep.id];
                          onUpdateOrdering(task.id, 'sequential', newDeps);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg min-h-[36px] items-center justify-center ${
                          isSelected
                            ? 'bg-blue-100 dark:bg-blue-900 border border-blue-300 dark:border-blue-700'
                            : 'bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600'
                        }`}
                      >
                        <Text
                          className={`text-xs ${
                            isSelected ? 'text-blue-700 dark:text-blue-300 font-medium' : 'text-gray-600 dark:text-gray-400'
                          }`}
                          numberOfLines={1}
                        >
                          {dep.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {otherTasks.length === 0 ? (
                    <Text className="text-xs text-gray-400 dark:text-gray-500">No other tasks available</Text>
                  ) : null}
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
