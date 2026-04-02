import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../src/components/EmptyState';

export default function EventsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">Events</Text>
      </View>
      <EmptyState
        icon="calendar-outline"
        title="No events yet"
        description="Events will appear here once created. Sunday services, Wednesday meetings, and special events."
        actionLabel="Coming in Phase 3"
      />
    </SafeAreaView>
  );
}
