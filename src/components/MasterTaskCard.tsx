import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { SkillCatalogItem, SkillCategory } from '../types/database';

const categoryColors: Record<SkillCategory, { bg: string; text: string }> = {
  Audio: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-700 dark:text-blue-300' },
  Visual: { bg: 'bg-purple-100 dark:bg-purple-900', text: 'text-purple-700 dark:text-purple-300' },
  Lighting: { bg: 'bg-amber-100 dark:bg-amber-900', text: 'text-amber-700 dark:text-amber-300' },
  Music: { bg: 'bg-rose-100 dark:bg-rose-900', text: 'text-rose-700 dark:text-rose-300' },
  Setup: { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-700 dark:text-green-300' },
  Technical: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-700 dark:text-gray-300' },
};

interface MasterTaskCardProps {
  item: SkillCatalogItem;
  onEdit: () => void;
  onArchive: () => void;
  showActions: boolean;
}

export function MasterTaskCard({ item, onEdit, onArchive, showActions }: MasterTaskCardProps) {
  const color = categoryColors[item.category] ?? categoryColors.Technical;

  return (
    <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3 shadow-sm">
      <View className="flex-row items-start">
        <View className="flex-1 mr-2">
          <Text className="text-base font-bold text-gray-900 dark:text-white mb-1">
            {item.name}
          </Text>

          <View className="flex-row items-center flex-wrap gap-2 mb-1">
            <View className={`px-2 py-0.5 rounded-full ${color.bg}`}>
              <Text className={`text-xs font-medium ${color.text}`}>{item.category}</Text>
            </View>
            {item.estimated_duration != null ? (
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                ~{item.estimated_duration} min
              </Text>
            ) : null}
          </View>

          {item.description ? (
            <Text
              className="text-sm text-gray-500 dark:text-gray-400 leading-snug"
              numberOfLines={2}
            >
              {item.description}
            </Text>
          ) : null}
        </View>

        {showActions ? (
          <View className="flex-row items-center gap-1">
            <Pressable
              onPress={onEdit}
              className="w-11 h-11 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700 active:opacity-70"
              accessibilityLabel={`Edit ${item.name}`}
              accessibilityRole="button"
              hitSlop={4}
            >
              <Ionicons name="pencil-outline" size={20} color="#6B7280" />
            </Pressable>
            <Pressable
              onPress={onArchive}
              className="w-11 h-11 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700 active:opacity-70"
              accessibilityLabel={`Archive ${item.name}`}
              accessibilityRole="button"
              hitSlop={4}
            >
              <Ionicons name="archive-outline" size={20} color="#6B7280" />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}
