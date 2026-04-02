import { useCallback, useEffect } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEventStore } from '../../src/stores/eventStore';
import { useAuthStore } from '../../src/stores/authStore';
import { EmptyState } from '../../src/components/EmptyState';
import type { Event } from '../../src/types/database';

const statusStyles: Record<string, { bg: string; text: string }> = {
  upcoming: { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-700 dark:text-blue-300' },
  active: { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-700 dark:text-green-300' },
  completed: { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-500 dark:text-gray-400' },
  cancelled: { bg: 'bg-red-100 dark:bg-red-900', text: 'text-red-600 dark:text-red-400' },
};

export default function EventsScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const { events, isLoading, fetchEvents } = useEventStore();
  const isAdminOrLead = profile?.role === 'admin' || profile?.role === 'lead';

  useEffect(() => {
    fetchEvents();
  }, []);

  const renderEvent = useCallback(
    ({ item }: { item: Event }) => {
      const date = new Date(item.starts_at);
      const style = statusStyles[item.status] ?? statusStyles.upcoming;
      return (
        <Pressable
          className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3 active:opacity-80"
          onPress={() => router.push(`/event/${item.id}`)}
          accessibilityLabel={`${item.title}, ${item.status}`}
        >
          <View className="flex-row items-start justify-between">
            <View className="flex-1">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                {item.title}
              </Text>
              <Text className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                {' at '}
                {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
            <View className={`px-2.5 py-1 rounded-full ${style.bg}`}>
              <Text className={`text-xs font-semibold ${style.text}`}>
                {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center mt-2 gap-2">
            <View className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700">
              <Text className="text-xs text-gray-600 dark:text-gray-300">{item.event_type}</Text>
            </View>
          </View>
        </Pressable>
      );
    },
    []
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">Events</Text>
          {isAdminOrLead ? (
            <Pressable
              className="w-10 h-10 rounded-full bg-primary-600 items-center justify-center"
              onPress={() => router.push('/event/new')}
              accessibilityLabel="Create event"
            >
              <Ionicons name="add" size={24} color="#fff" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {events.length === 0 && !isLoading ? (
        <EmptyState
          icon="calendar-outline"
          title="No events yet"
          description="Create your first event to start coordinating Sunday services, rehearsals, and more."
          actionLabel={isAdminOrLead ? 'Create Event' : undefined}
          onAction={isAdminOrLead ? () => router.push('/event/new') : undefined}
        />
      ) : (
        <FlatList
          data={events}
          renderItem={renderEvent}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          refreshing={isLoading}
          onRefresh={fetchEvents}
        />
      )}
    </SafeAreaView>
  );
}
