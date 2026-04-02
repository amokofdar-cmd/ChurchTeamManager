import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';

export default function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
          Hey, {profile?.full_name?.split(' ')[0] ?? 'there'}
        </Text>
        <Text className="text-base text-gray-500 dark:text-gray-400 mb-6">
          Ready for today&apos;s service?
        </Text>

        {/* Quick Action Cards */}
        <View className="flex-row gap-3 mb-6">
          <QuickAction icon="calendar" label="Events" color="#4F46E5" />
          <QuickAction icon="cube" label="Inventory" color="#10B981" />
          <QuickAction icon="people" label="Team" color="#F59E0B" />
        </View>

        {/* Placeholder cards for future phases */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3">
          <View className="flex-row items-center mb-3">
            <Ionicons name="calendar-outline" size={20} color="#4F46E5" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Upcoming Events
            </Text>
          </View>
          <Text className="text-gray-500 dark:text-gray-400">
            No upcoming events yet. Create your first event to get started.
          </Text>
        </View>

        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3">
          <View className="flex-row items-center mb-3">
            <Ionicons name="checkmark-circle-outline" size={20} color="#10B981" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Your Tasks
            </Text>
          </View>
          <Text className="text-gray-500 dark:text-gray-400">
            No tasks assigned yet. Tasks will appear here when events are created.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, color }: { icon: string; label: string; color: string }) {
  return (
    <Pressable className="flex-1 bg-white dark:bg-gray-800 rounded-xl p-4 items-center active:opacity-80">
      <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={28} color={color} />
      <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-2">{label}</Text>
    </Pressable>
  );
}
