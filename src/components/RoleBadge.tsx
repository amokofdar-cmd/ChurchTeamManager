import { View, Text } from 'react-native';
import type { Role } from '../types/database';

const roleStyles: Record<Role, { bg: string; text: string }> = {
  admin: { bg: 'bg-indigo-100 dark:bg-indigo-900', text: 'text-indigo-700 dark:text-indigo-300' },
  lead: { bg: 'bg-amber-100 dark:bg-amber-900', text: 'text-amber-700 dark:text-amber-300' },
  member: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-300' },
};

const roleLabels: Record<Role, string> = {
  admin: 'Admin',
  lead: 'Lead',
  member: 'Member',
};

export function RoleBadge({ role }: { role: Role }) {
  const style = roleStyles[role];
  return (
    <View className={`px-2.5 py-1 rounded-full ${style.bg}`}>
      <Text className={`text-xs font-semibold ${style.text}`}>
        {roleLabels[role]}
      </Text>
    </View>
  );
}
