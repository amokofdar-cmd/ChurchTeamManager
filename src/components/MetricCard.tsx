import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  trend?: 'up' | 'down' | 'stable';
}

export function MetricCard({ title, value, subtitle, icon, color, trend }: MetricCardProps) {
  return (
    <View className="bg-white dark:bg-gray-800 rounded-xl p-4 flex-1 min-w-[140px]">
      <View className="flex-row items-center justify-between mb-2">
        <Ionicons name={icon} size={20} color={color} />
        {trend ? (
          <Ionicons
            name={trend === 'up' ? 'trending-up' : trend === 'down' ? 'trending-down' : 'remove'}
            size={16}
            color={trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : '#9CA3AF'}
          />
        ) : null}
      </View>
      <Text className="text-2xl font-bold text-gray-900 dark:text-white">{value}</Text>
      <Text className="text-sm text-gray-500 dark:text-gray-400">{title}</Text>
      {subtitle ? (
        <Text className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</Text>
      ) : null}
    </View>
  );
}
