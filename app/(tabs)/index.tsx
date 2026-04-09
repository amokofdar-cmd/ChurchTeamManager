import { View, Text, ScrollView, Pressable, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/stores/authStore';
import { useActiveEvent } from '../../src/hooks/useActiveEvent';
import type { ClockIn, Event, LateStatus, Task } from '../../src/types/database';

export default function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const router = useRouter();
  const {
    activeEvent,
    clockIns,
    tasks,
    upcomingEvents,
    isLoading,
    hasUserClockedIn,
  } = useActiveEvent(profile?.id);

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
          Hey, {profile?.full_name?.split(' ')[0] ?? 'there'}
        </Text>
        <Text className="text-base text-gray-500 dark:text-gray-400 mb-6">
          {activeEvent ? 'Event in progress' : "Ready for today's service?"}
        </Text>

        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#4F46E5" />
          </View>
        ) : activeEvent ? (
          <ActiveEventView
            event={activeEvent}
            clockIns={clockIns}
            tasks={tasks}
            hasUserClockedIn={hasUserClockedIn}
            onClockIn={() => router.push(`/event/${activeEvent.id}`)}
          />
        ) : (
          <UpcomingView
            events={upcomingEvents}
            onEventPress={(id) => router.push(`/event/${id}`)}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

interface ActiveEventViewProps {
  event: Event;
  clockIns: ClockIn[];
  tasks: Task[];
  hasUserClockedIn: boolean;
  onClockIn: () => void;
}

function ActiveEventView({
  event,
  clockIns,
  tasks,
  hasUserClockedIn,
  onClockIn,
}: ActiveEventViewProps) {
  const inProgress = tasks.filter((t) => t.status === 'in_progress');
  const completed = tasks.filter((t) => t.status === 'completed');
  const remaining = tasks.filter((t) => t.status === 'pending');
  const total = tasks.length;

  return (
    <>
      {/* Live event banner */}
      <View className="bg-primary-600 px-4 py-3 rounded-xl mb-4">
        <View className="flex-row items-center mb-1">
          <View className="w-2 h-2 rounded-full bg-red-400 mr-2" />
          <Text className="text-primary-100 text-xs font-semibold uppercase tracking-wide">
            Live Now
          </Text>
        </View>
        <Text className="text-white font-bold text-lg">{event.title}</Text>
      </View>

      {/* Clock In CTA — only when user hasn't clocked in */}
      {!hasUserClockedIn ? (
        <Pressable
          className="bg-green-600 rounded-xl py-4 px-6 mb-4 items-center min-h-[56px] active:bg-green-700"
          onPress={onClockIn}
          accessibilityRole="button"
          accessibilityLabel="Clock in to the active event"
        >
          <View className="flex-row items-center">
            <Ionicons name="camera" size={22} color="#FFFFFF" />
            <Text className="text-white text-lg font-bold ml-2">
              Clock In Now
            </Text>
          </View>
          <Text className="text-green-100 text-xs mt-1">
            A selfie is required to clock in
          </Text>
        </Pressable>
      ) : null}

      {/* Task progress */}
      <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="font-semibold text-gray-900 dark:text-white">
            Task Progress
          </Text>
          <Text className="text-xs text-gray-500 dark:text-gray-400">
            {completed.length}/{total}
          </Text>
        </View>
        {total > 0 ? (
          <>
            <View className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden flex-row">
              {completed.length > 0 ? (
                <View style={{ flex: completed.length }} className="bg-green-500" />
              ) : null}
              {inProgress.length > 0 ? (
                <View style={{ flex: inProgress.length }} className="bg-blue-500" />
              ) : null}
              {remaining.length > 0 ? (
                <View style={{ flex: remaining.length }} />
              ) : null}
            </View>
            <View className="flex-row justify-between mt-2">
              <Text className="text-xs text-green-600 dark:text-green-400">
                {completed.length} done
              </Text>
              <Text className="text-xs text-blue-600 dark:text-blue-400">
                {inProgress.length} active
              </Text>
              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {remaining.length} remaining
              </Text>
            </View>
          </>
        ) : (
          <Text className="text-sm text-gray-500 dark:text-gray-400">
            No tasks have been added to this event yet.
          </Text>
        )}
      </View>

      {/* Clock-in feed */}
      <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
        <Text className="font-semibold text-gray-900 dark:text-white mb-3">
          Who&apos;s Here
        </Text>
        {clockIns.length === 0 ? (
          <View className="py-4 items-center">
            <Ionicons name="people-outline" size={28} color="#9CA3AF" />
            <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              No one has clocked in yet.
            </Text>
          </View>
        ) : (
          clockIns.map((ci, idx) => (
            <View
              key={ci.id}
              className={`flex-row items-center py-2 ${
                idx < clockIns.length - 1
                  ? 'border-b border-gray-100 dark:border-gray-700'
                  : ''
              }`}
            >
              <Image
                source={{ uri: ci.selfie_url }}
                className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700"
                accessibilityLabel={`${ci.user?.full_name ?? 'Team member'} selfie`}
              />
              <View className="flex-1 ml-3">
                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                  {ci.user?.full_name ?? 'Team Member'}
                </Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(ci.clocked_in_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <LateBadge status={ci.late_status} />
            </View>
          ))
        )}
      </View>
    </>
  );
}

function LateBadge({ status }: { status: LateStatus }) {
  if (status === 'on_time') return null;
  const isApproved = status === 'approved_late';
  return (
    <View
      className={`px-2 py-1 rounded-full ${
        isApproved ? 'bg-amber-100 dark:bg-amber-900' : 'bg-red-100 dark:bg-red-900'
      }`}
    >
      <Text
        className={`text-xs font-medium ${
          isApproved
            ? 'text-amber-700 dark:text-amber-300'
            : 'text-red-700 dark:text-red-300'
        }`}
      >
        {isApproved ? 'Late (approved)' : 'Late'}
      </Text>
    </View>
  );
}

interface UpcomingViewProps {
  events: Event[];
  onEventPress: (id: string) => void;
}

function UpcomingView({ events, onEventPress }: UpcomingViewProps) {
  const router = useRouter();
  return (
    <>
      <View className="flex-row gap-3 mb-6">
        <QuickAction
          icon="calendar"
          label="Events"
          color="#4F46E5"
          onPress={() => router.push('/(tabs)/events')}
        />
        <QuickAction
          icon="cube"
          label="Inventory"
          color="#10B981"
          onPress={() => router.push('/(tabs)/inventory')}
        />
        <QuickAction
          icon="people"
          label="Team"
          color="#F59E0B"
          onPress={() => router.push('/(tabs)/team')}
        />
      </View>

      <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3">
        <View className="flex-row items-center mb-3">
          <Ionicons name="calendar-outline" size={20} color="#4F46E5" />
          <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
            Upcoming Events
          </Text>
        </View>
        {events.length === 0 ? (
          <Text className="text-sm text-gray-500 dark:text-gray-400">
            No upcoming events. Create one to get started.
          </Text>
        ) : (
          events.map((ev, idx) => (
            <Pressable
              key={ev.id}
              onPress={() => onEventPress(ev.id)}
              className={`flex-row items-center py-3 min-h-[44px] ${
                idx < events.length - 1
                  ? 'border-b border-gray-100 dark:border-gray-700'
                  : ''
              }`}
              accessibilityRole="button"
              accessibilityLabel={`Open event ${ev.title}`}
            >
              <Ionicons name="calendar" size={20} color="#4F46E5" />
              <View className="flex-1 ml-3">
                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                  {ev.title}
                </Text>
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(ev.starts_at).toLocaleDateString()} at{' '}
                  {new Date(ev.starts_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
            </Pressable>
          ))
        )}
      </View>
    </>
  );
}

interface QuickActionProps {
  icon: string;
  label: string;
  color: string;
  onPress?: () => void;
}

function QuickAction({ icon, label, color, onPress }: QuickActionProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 bg-white dark:bg-gray-800 rounded-xl p-4 items-center active:opacity-80 min-h-[44px]"
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={28} color={color} />
      <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-2">
        {label}
      </Text>
    </Pressable>
  );
}
