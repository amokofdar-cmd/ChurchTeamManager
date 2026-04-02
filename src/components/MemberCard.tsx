import { View, Text, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Profile } from '../types/database';
import { RoleBadge } from './RoleBadge';

interface MemberCardProps {
  member: Profile;
  onPress?: () => void;
  showActions?: boolean;
}

export function MemberCard({ member, onPress, showActions }: MemberCardProps) {
  return (
    <Pressable
      className="flex-row items-center p-4 bg-white dark:bg-gray-800 rounded-xl mb-2 active:opacity-80"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${member.full_name}, ${member.role}`}
    >
      {member.avatar_url ? (
        <Image
          source={{ uri: member.avatar_url }}
          className="w-12 h-12 rounded-full bg-gray-200"
          accessibilityLabel={`${member.full_name}'s avatar`}
        />
      ) : (
        <View className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900 items-center justify-center">
          <Text className="text-lg font-bold text-primary-600 dark:text-primary-300">
            {member.full_name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}

      <View className="flex-1 ml-3">
        <Text className="text-base font-semibold text-gray-900 dark:text-white">
          {member.full_name}
        </Text>
        {member.phone ? (
          <Text className="text-sm text-gray-500 dark:text-gray-400">{member.phone}</Text>
        ) : null}
      </View>

      <RoleBadge role={member.role} />

      {showActions ? (
        <Ionicons name="chevron-forward" size={20} color="#9CA3AF" style={{ marginLeft: 8 }} />
      ) : null}
    </Pressable>
  );
}
