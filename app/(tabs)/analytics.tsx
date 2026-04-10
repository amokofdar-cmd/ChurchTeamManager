import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, Dimensions, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart, ProgressChart } from 'react-native-chart-kit';
import { MetricCard } from '../../src/components/MetricCard';
import { useAnalytics } from '../../src/hooks/useAnalytics';
import { useAuthStore } from '../../src/stores/authStore';
import { useTeamStore } from '../../src/stores/teamStore';

type DateRange = '7d' | '30d' | '90d';

const screenWidth = Dimensions.get('window').width - 32; // padding

export default function AnalyticsScreen() {
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [selectedMember, setSelectedMember] = useState<string | undefined>(undefined);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const profile = useAuthStore((s) => s.profile);
  const isAdmin = profile?.role === 'admin';
  const members = useTeamStore((s) => s.members);
  const fetchMembers = useTeamStore((s) => s.fetchMembers);

  useEffect(() => {
    if (isAdmin && members.length === 0) {
      void fetchMembers();
    }
  }, [isAdmin, members.length, fetchMembers]);

  // Members see only their own data; admins default to all, can filter
  // to a specific member via the dropdown.
  const effectiveUserId = isAdmin ? selectedMember : profile?.id;

  const {
    attendanceStats,
    taskStats,
    equipmentStats,
    capacityInsight,
    attendanceOverTime,
    punctuality,
    taskDuration,
    whoDidWhatByMember,
    isLoading,
  } = useAnalytics(dateRange, effectiveUserId);

  const overallAttendanceRate =
    attendanceStats.length > 0
      ? attendanceStats.reduce((sum, s) => sum + s.rate, 0) / attendanceStats.length
      : 0;

  const overallTaskRate =
    taskStats.length > 0
      ? taskStats.reduce((sum, s) => sum + s.completionRate, 0) / taskStats.length
      : 0;

  const chartConfig = {
    backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
    backgroundGradientFrom: isDark ? '#1F2937' : '#FFFFFF',
    backgroundGradientTo: isDark ? '#1F2937' : '#FFFFFF',
    decimalPlaces: 0,
    color: (opacity = 1) => isDark ? `rgba(129, 140, 248, ${opacity})` : `rgba(79, 70, 229, ${opacity})`,
    labelColor: (opacity = 1) => isDark ? `rgba(156, 163, 175, ${opacity})` : `rgba(107, 114, 128, ${opacity})`,
    style: { borderRadius: 12 },
    propsForDots: { r: '4', strokeWidth: '2', stroke: '#4F46E5' },
  };

  // Build line chart data from attendance over time
  const lineChartData = {
    labels: attendanceOverTime.length > 0
      ? attendanceOverTime.map((d) => d.label)
      : ['No data'],
    datasets: [{
      data: attendanceOverTime.length > 0
        ? attendanceOverTime.map((d) => Math.round(d.rate * 100))
        : [0],
      strokeWidth: 2,
    }],
    legend: ['Attendance %'],
  };

  // Build bar chart data from task stats
  const barChartData = {
    labels: taskStats.length > 0
      ? taskStats.slice(0, 6).map((s) => s.taskType.substring(0, 8))
      : ['No data'],
    datasets: [{
      data: taskStats.length > 0
        ? taskStats.slice(0, 6).map((s) => Math.round(s.completionRate * 100))
        : [0],
    }],
    legend: ['Completion %'],
  };

  // Build progress chart data from equipment stats
  const eqTotal = equipmentStats.totalItems || 1;
  const progressData = {
    labels: ['Available', 'In Use', 'Maint.'],
    data: [
      equipmentStats.available / eqTotal,
      equipmentStats.inUse / eqTotal,
      equipmentStats.maintenance / eqTotal,
    ],
    colors: ['#10B981', '#4F46E5', '#F59E0B'],
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Analytics</Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Data-driven insights for your team
        </Text>

        {/* Date Range Selector */}
        <View className="flex-row gap-2 mb-4">
          {(['7d', '30d', '90d'] as DateRange[]).map((range) => (
            <Pressable
              key={range}
              className={`px-4 py-2 rounded-full ${
                dateRange === range ? 'bg-primary-600' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
              onPress={() => setDateRange(range)}
            >
              <Text className={`text-sm font-medium ${dateRange === range ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                {range === '7d' ? 'Week' : range === '30d' ? 'Month' : 'Quarter'}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Admin-only: person filter dropdown */}
        {isAdmin ? (
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by Member
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityLabel="Filter analytics by member"
            >
              <Pressable
                className={`px-4 py-2 rounded-full mr-2 ${
                  !selectedMember
                    ? 'bg-primary-600'
                    : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                }`}
                onPress={() => setSelectedMember(undefined)}
                accessibilityRole="button"
                accessibilityState={{ selected: !selectedMember }}
              >
                <Text
                  className={`text-sm font-medium ${
                    !selectedMember ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  All Members
                </Text>
              </Pressable>
              {members.map((m) => (
                <Pressable
                  key={m.id}
                  className={`px-4 py-2 rounded-full mr-2 ${
                    selectedMember === m.id
                      ? 'bg-primary-600'
                      : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                  }`}
                  onPress={() => setSelectedMember(m.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedMember === m.id }}
                >
                  <Text
                    className={`text-sm font-medium ${
                      selectedMember === m.id ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {m.full_name.split(' ')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : (
          <View className="mb-4 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <Text className="text-xs text-blue-700 dark:text-blue-300">
              Showing your personal analytics
            </Text>
          </View>
        )}

        {/* Summary Cards */}
        <View className="flex-row gap-3 mb-4">
          <MetricCard
            title="Attendance"
            value={`${Math.round(overallAttendanceRate * 100)}%`}
            icon="people"
            color="#4F46E5"
            trend={overallAttendanceRate > 0.7 ? 'up' : 'stable'}
          />
          <MetricCard
            title="Task Rate"
            value={`${Math.round(overallTaskRate * 100)}%`}
            icon="checkmark-circle"
            color="#10B981"
            trend={overallTaskRate > 0.8 ? 'up' : 'stable'}
          />
        </View>
        <View className="flex-row gap-3 mb-6">
          <MetricCard
            title="Equipment"
            value={equipmentStats.totalItems.toString()}
            subtitle={`${equipmentStats.available} available`}
            icon="hardware-chip"
            color="#F59E0B"
          />
          <MetricCard
            title="Capacity"
            value={capacityInsight.needMorePeople ? 'Alert' : 'OK'}
            subtitle={capacityInsight.setupTimeTrend}
            icon={capacityInsight.needMorePeople ? 'warning' : 'checkmark-circle'}
            color={capacityInsight.needMorePeople ? '#EF4444' : '#10B981'}
          />
        </View>

        {/* Attendance Over Time - Line Chart */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Ionicons name="trending-up" size={20} color="#4F46E5" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Attendance Over Time
            </Text>
          </View>
          {isLoading ? (
            <Text className="text-gray-500 dark:text-gray-400">Loading chart data...</Text>
          ) : attendanceOverTime.length > 0 ? (
            <LineChart
              data={lineChartData}
              width={screenWidth - 32}
              height={200}
              chartConfig={chartConfig}
              bezier
              style={{ borderRadius: 12 }}
              yAxisSuffix="%"
            />
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Attendance data will populate as events are completed.
            </Text>
          )}
        </View>

        {/* Task Completion by Type - Bar Chart */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Ionicons name="bar-chart" size={20} color="#10B981" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Task Completion by Type
            </Text>
          </View>
          {isLoading ? (
            <Text className="text-gray-500 dark:text-gray-400">Loading chart data...</Text>
          ) : taskStats.length > 0 ? (
            <BarChart
              data={barChartData}
              width={screenWidth - 32}
              height={200}
              chartConfig={{
                ...chartConfig,
                color: (opacity = 1) => isDark ? `rgba(52, 211, 153, ${opacity})` : `rgba(16, 185, 129, ${opacity})`,
              }}
              style={{ borderRadius: 12 }}
              yAxisSuffix="%"
              yAxisLabel=""
            />
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Task data will populate as tasks are completed.
            </Text>
          )}
        </View>

        {/* Equipment Status - Progress Ring */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Ionicons name="hardware-chip" size={20} color="#F59E0B" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Equipment Distribution
            </Text>
          </View>
          {isLoading ? (
            <Text className="text-gray-500 dark:text-gray-400">Loading chart data...</Text>
          ) : equipmentStats.totalItems > 0 ? (
            <View>
              <ProgressChart
                data={progressData}
                width={screenWidth - 32}
                height={200}
                chartConfig={{
                  ...chartConfig,
                  color: (opacity = 1, index) => {
                    const colors = ['rgba(16, 185, 129, ', 'rgba(79, 70, 229, ', 'rgba(245, 158, 11, '];
                    return (colors[index ?? 0] ?? colors[0]) + `${opacity})`;
                  },
                }}
                style={{ borderRadius: 12 }}
                strokeWidth={12}
                radius={28}
                hideLegend={false}
              />
              <View className="flex-row justify-around mt-2">
                <View className="items-center">
                  <Text className="text-2xl font-bold text-green-600">{equipmentStats.available}</Text>
                  <Text className="text-xs text-gray-500 dark:text-gray-400">Available</Text>
                </View>
                <View className="items-center">
                  <Text className="text-2xl font-bold text-indigo-600">{equipmentStats.inUse}</Text>
                  <Text className="text-xs text-gray-500 dark:text-gray-400">In Use</Text>
                </View>
                <View className="items-center">
                  <Text className="text-2xl font-bold text-amber-500">{equipmentStats.maintenance}</Text>
                  <Text className="text-xs text-gray-500 dark:text-gray-400">Maintenance</Text>
                </View>
              </View>
            </View>
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Equipment data will appear as inventory is tracked.
            </Text>
          )}
        </View>

        {/* Capacity Insight */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-2">
            <Ionicons name="analytics" size={20} color="#4F46E5" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Team Capacity
            </Text>
          </View>
          <Text className="text-base text-gray-600 dark:text-gray-400">
            {capacityInsight.reason}
          </Text>
          {capacityInsight.evidence ? (
            <Text className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              {capacityInsight.evidence}
            </Text>
          ) : null}
          <Text className="text-sm text-gray-400 dark:text-gray-500 mt-2">
            Based on last {dateRange === '7d' ? '7 days' : dateRange === '30d' ? '30 days' : '90 days'} of data
          </Text>
        </View>

        {/* Attendance Breakdown */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Attendance by Member
          </Text>
          {attendanceStats.length > 0 ? (
            attendanceStats.map((stat) => (
              <View key={stat.memberId} className="flex-row items-center py-2 border-b border-gray-100 dark:border-gray-700">
                <View className="flex-1">
                  <Text className="text-base text-gray-900 dark:text-white">{stat.memberName}</Text>
                  <Text className="text-xs text-gray-500 dark:text-gray-400">
                    {stat.attended}/{stat.totalEvents} events{stat.lateCount > 0 ? ` (${stat.lateCount} late)` : ''}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className={`text-lg font-bold ${stat.rate >= 0.8 ? 'text-green-600' : stat.rate >= 0.5 ? 'text-amber-500' : 'text-red-500'}`}>
                    {Math.round(stat.rate * 100)}%
                  </Text>
                  <Text className="text-xs text-gray-400">
                    {stat.trend === 'improving' ? 'Improving' : stat.trend === 'declining' ? 'Declining' : 'Stable'}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Attendance data will populate as events are completed and members clock in.
            </Text>
          )}
        </View>

        {/* V2: Punctuality Summary Card */}
        <View className="flex-row gap-3 mb-4">
          <MetricCard
            title="Punctuality"
            value={`${punctuality.overallAvgMinutes > 0 ? '+' : ''}${Math.round(punctuality.overallAvgMinutes)} min`}
            subtitle={punctuality.overallAvgMinutes <= 0 ? 'Avg early' : 'Avg late'}
            icon="time"
            color={punctuality.overallAvgMinutes <= 5 ? '#10B981' : '#F59E0B'}
          />
        </View>

        {/* V2: Clock-In Punctuality by Member - Bar Chart */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Ionicons name="time" size={20} color="#4F46E5" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Clock-In Punctuality by Member
            </Text>
          </View>
          {isLoading ? (
            <Text className="text-gray-500 dark:text-gray-400">Loading chart data...</Text>
          ) : punctuality.memberStats.length > 0 ? (
            <BarChart
              data={{
                labels: punctuality.memberStats.slice(0, 6).map((s) => s.memberName.substring(0, 8)),
                datasets: [{
                  data: punctuality.memberStats.slice(0, 6).map((s) => Math.round(s.avgDiffMinutes)),
                }],
              }}
              width={screenWidth - 32}
              height={200}
              chartConfig={{
                ...chartConfig,
                color: (opacity = 1) =>
                  isDark
                    ? `rgba(129, 140, 248, ${opacity})`
                    : `rgba(79, 70, 229, ${opacity})`,
              }}
              style={{ borderRadius: 12 }}
              yAxisSuffix=" min"
              yAxisLabel=""
            />
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Punctuality data will appear as events are completed with clock-ins.
            </Text>
          )}
        </View>

        {/* V2: Task Duration by Type - Bar Chart */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Ionicons name="timer" size={20} color="#10B981" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Task Duration by Type
            </Text>
          </View>
          {isLoading ? (
            <Text className="text-gray-500 dark:text-gray-400">Loading chart data...</Text>
          ) : taskDuration.length > 0 ? (
            <View>
              <BarChart
                data={{
                  labels: taskDuration.slice(0, 6).map((s) => s.taskType.substring(0, 8)),
                  datasets: [{
                    data: taskDuration.slice(0, 6).map((s) => Math.round(s.avgActualMinutes)),
                  }],
                }}
                width={screenWidth - 32}
                height={200}
                chartConfig={{
                  ...chartConfig,
                  color: (opacity = 1) =>
                    isDark
                      ? `rgba(52, 211, 153, ${opacity})`
                      : `rgba(16, 185, 129, ${opacity})`,
                }}
                style={{ borderRadius: 12 }}
                yAxisSuffix=" min"
                yAxisLabel=""
              />
              <View className="mt-3">
                <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Estimate Accuracy
                </Text>
                {taskDuration.map((stat) => (
                  <View key={stat.taskType} className="flex-row justify-between py-1 border-b border-gray-100 dark:border-gray-700">
                    <Text className="text-sm text-gray-600 dark:text-gray-400">{stat.taskType}</Text>
                    <Text className="text-sm font-medium text-gray-900 dark:text-white">
                      {stat.estimateAccuracyPct}% accuracy ({stat.sampleCount} tasks)
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Task duration data will populate as tasks are started and completed.
            </Text>
          )}
        </View>

        {/* V2: Who Did What - Per-Member History */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Ionicons name="people" size={20} color="#8B5CF6" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Who Did What
            </Text>
          </View>
          {isLoading ? (
            <Text className="text-gray-500 dark:text-gray-400">Loading task history...</Text>
          ) : whoDidWhatByMember.filter((m) => m.totalTasks > 0).length > 0 ? (
            whoDidWhatByMember
              .filter((m) => m.totalTasks > 0)
              .map((member) => (
                <View key={member.memberId} className="mb-4">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-base font-semibold text-gray-900 dark:text-white">
                      {member.memberName}
                    </Text>
                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                      {member.totalTasks} tasks | {member.totalMinutes} min
                    </Text>
                  </View>
                  {member.tasks.slice(0, 5).map((task) => (
                    <View key={task.taskId} className="ml-3 py-1 border-b border-gray-100 dark:border-gray-700">
                      <Text className="text-sm text-gray-800 dark:text-gray-200">{task.taskTitle}</Text>
                      <Text className="text-xs text-gray-400 dark:text-gray-500">
                        {task.eventTitle} | {task.durationMinutes != null ? `${task.durationMinutes} min` : 'N/A'}
                      </Text>
                    </View>
                  ))}
                  {member.tasks.length > 5 ? (
                    <Text className="text-xs text-gray-400 dark:text-gray-500 ml-3 mt-1">
                      +{member.tasks.length - 5} more tasks
                    </Text>
                  ) : null}
                </View>
              ))
          ) : (
            <Text className="text-gray-500 dark:text-gray-400">
              Task assignment history will populate as events are completed.
            </Text>
          )}
        </View>

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
}
