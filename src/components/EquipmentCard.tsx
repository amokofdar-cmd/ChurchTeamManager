import { View, Text, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Equipment } from '../types/database';

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  available: { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-700 dark:text-green-300', label: 'Available' },
  in_use: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-700 dark:text-blue-300', label: 'In Use' },
  maintenance: { bg: 'bg-amber-100 dark:bg-amber-900', text: 'text-amber-700 dark:text-amber-300', label: 'Maintenance' },
  retired: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-500 dark:text-gray-400', label: 'Retired' },
};

const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  Audio: 'musical-notes',
  Visual: 'videocam',
  Lighting: 'bulb',
  Furniture: 'grid',
  Cables: 'git-branch',
  Other: 'cube',
};

interface EquipmentCardProps {
  item: Equipment;
  onPress?: () => void;
}

export function EquipmentCard({ item, onPress }: EquipmentCardProps) {
  const status = statusColors[item.status] ?? statusColors.available;
  const icon = categoryIcons[item.category] ?? 'cube';

  return (
    <Pressable
      className="flex-row items-center p-3 bg-white dark:bg-gray-800 rounded-xl mb-2 active:opacity-80"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.category}, ${status.label}`}
    >
      {item.photo_url ? (
        <Image
          source={{ uri: item.photo_url }}
          className="w-14 h-14 rounded-lg bg-gray-200"
        />
      ) : (
        <View className="w-14 h-14 rounded-lg bg-gray-100 dark:bg-gray-700 items-center justify-center">
          <Ionicons name={icon} size={24} color="#9CA3AF" />
        </View>
      )}

      <View className="flex-1 ml-3">
        <Text className="text-base font-semibold text-gray-900 dark:text-white" numberOfLines={1}>
          {item.name}
        </Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400">{item.category}</Text>
        {item.current_holder ? (
          <Text className="text-xs text-gray-400 dark:text-gray-500">
            Held by {item.current_holder.full_name}
          </Text>
        ) : null}
      </View>

      <View className={`px-2 py-1 rounded-full ${status.bg}`}>
        <Text className={`text-xs font-medium ${status.text}`}>{status.label}</Text>
      </View>
    </Pressable>
  );
}
