import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { MetricCard } from '../../src/components/MetricCard';
import { useAuthStore } from '../../src/stores/authStore';
import type { AttendanceStats, CapacityInsight, EquipmentStats } from '../../src/services/analytics';

type DateRange = '7d' | '30d' | '90d';

export default function AnalyticsScreen() {
  const profile = useAuthStore((s) => s.profile);
  const [dateRange, setDateRange] = useState<DateRange>('30d');

  // In production, these would be computed from real data
  // For now, show the structure with placeholder data
  const attendanceRate = 0.85;
  const taskCompletionRate = 0.92;
  const avgSetupTime = 45;
  const spofCount = 2;

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <ScrollView className="flex-1 px-4 pt-4">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Analytics</Text>
        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Data-driven insights for your team
        </Text>

        {/* Date Range Selector */}
        <View className="flex-row gap-2 mb-6">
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

        {/* Summary Cards */}
        <View className="flex-row gap-3 mb-4">
          <MetricCard
            title="Attendance"
            value={`${Math.round(attendanceRate * 100)}%`}
            icon="people"
            color="#4F46E5"
            trend="up"
          />
          <MetricCard
            title="Task Rate"
            value={`${Math.round(taskCompletionRate * 100)}%`}
            icon="checkmark-circle"
            color="#10B981"
            trend="stable"
          />
        </View>
        <View className="flex-row gap-3 mb-6">
          <MetricCard
            title="Setup Time"
            value={`${avgSetupTime}m`}
            subtitle="avg per event"
            icon="time"
            color="#F59E0B"
            trend="down"
          />
          <MetricCard
            title="SPOFs"
            value={spofCount.toString()}
            subtitle="skills at risk"
            icon="warning"
            color={spofCount > 0 ? '#EF4444' : '#10B981'}
          />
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
            Team capacity appears adequate. Setup times are stable and task completion is high.
          </Text>
          <Text className="text-sm text-gray-400 dark:text-gray-500 mt-2">
            Based on last {dateRange === '7d' ? '7 days' : dateRange === '30d' ? '30 days' : '90 days'} of data
          </Text>
        </View>

        {/* Attendance Breakdown */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Attendance by Member
          </Text>
          <Text className="text-gray-500 dark:text-gray-400">
            Attendance data will populate as events are completed and members clock in.
          </Text>
        </View>

        {/* Equipment Status */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
          <Text className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Equipment Status
          </Text>
          <Text className="text-gray-500 dark:text-gray-400">
            Equipment utilization data will appear as inventory is tracked.
          </Text>
        </View>

        {/* SPOF Alerts */}
        <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-8">
          <View className="flex-row items-center mb-2">
            <Ionicons name="alert-circle" size={20} color="#EF4444" />
            <Text className="text-lg font-semibold text-gray-900 dark:text-white ml-2">
              Single Points of Failure
            </Text>
          </View>
          <Text className="text-gray-500 dark:text-gray-400">
            Skills held by only one person will be flagged here with cross-training recommendations.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
