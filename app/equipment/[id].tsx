import { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, Alert, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEquipmentStore } from '../../src/stores/equipmentStore';
import { useAuthStore } from '../../src/stores/authStore';
import { useTeamStore } from '../../src/stores/teamStore';
import { Button } from '../../src/components/Button';
import type { EquipmentHandoff, Profile } from '../../src/types/database';

export default function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const { selectedItem, isLoading, fetchEquipmentById, handoffEquipment, retireEquipment, handoffHistory, fetchHandoffHistory } = useEquipmentStore();
  const { members, fetchMembers } = useTeamStore();
  const isAdminOrLead = profile?.role === 'admin' || profile?.role === 'lead';

  useEffect(() => {
    if (id) {
      fetchEquipmentById(id);
      fetchHandoffHistory(id);
      fetchMembers();
    }
  }, [id]);

  const handleHandoff = (toUser: Profile) => {
    if (!selectedItem || !profile) return;
    Alert.alert(
      'Confirm Handoff',
      `Hand off "${selectedItem.name}" to ${toUser.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await handoffEquipment({
                equipment_id: selectedItem.id,
                from_user_id: selectedItem.current_holder_id,
                to_user_id: toUser.id,
              });
            } catch {
              Alert.alert('Error', 'Failed to complete handoff');
            }
          },
        },
      ]
    );
  };

  const handleReturn = () => {
    if (!selectedItem || !profile) return;
    Alert.alert('Return Equipment', `Return "${selectedItem.name}" to available?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Return',
        onPress: async () => {
          try {
            await handoffEquipment({
              equipment_id: selectedItem.id,
              from_user_id: selectedItem.current_holder_id,
              to_user_id: null,
            });
          } catch {
            Alert.alert('Error', 'Failed to return equipment');
          }
        },
      },
    ]);
  };

  const handleRetire = () => {
    if (!selectedItem) return;
    Alert.alert('Retire Equipment', `This will remove "${selectedItem.name}" from active inventory.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Retire',
        style: 'destructive',
        onPress: async () => {
          try {
            await retireEquipment(selectedItem.id);
            router.back();
          } catch {
            Alert.alert('Error', 'Failed to retire equipment');
          }
        },
      },
    ]);
  };

  if (isLoading || !selectedItem) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900 items-center justify-center">
        <ActivityIndicator size="large" color="#4F46E5" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900">
      <ScrollView className="flex-1">
        {/* Header with photo */}
        {selectedItem.photo_url ? (
          <Image source={{ uri: selectedItem.photo_url }} className="w-full h-56 bg-gray-200" />
        ) : (
          <View className="w-full h-40 bg-gray-200 dark:bg-gray-700 items-center justify-center">
            <Ionicons name="cube" size={48} color="#9CA3AF" />
          </View>
        )}

        <View className="px-4 pt-4">
          {/* Name and status */}
          <View className="flex-row items-start justify-between mb-2">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white flex-1">
              {selectedItem.name}
            </Text>
          </View>

          <View className="flex-row items-center gap-2 mb-4">
            <View className="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-700">
              <Text className="text-sm text-gray-600 dark:text-gray-300">{selectedItem.category}</Text>
            </View>
            <View className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900">
              <Text className="text-sm text-blue-600 dark:text-blue-300">
                {selectedItem.status.replace('_', ' ')}
              </Text>
            </View>
          </View>

          {selectedItem.description ? (
            <Text className="text-base text-gray-600 dark:text-gray-400 mb-4">
              {selectedItem.description}
            </Text>
          ) : null}

          {/* Current holder */}
          <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
            <Text className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
              Current Holder
            </Text>
            <Text className="text-base font-semibold text-gray-900 dark:text-white">
              {selectedItem.current_holder?.full_name ?? 'No one — available'}
            </Text>
          </View>

          {/* Actions */}
          <View className="gap-3 mb-6">
            {selectedItem.current_holder_id === profile?.id ? (
              <Button title="Return Equipment" variant="secondary" onPress={handleReturn} />
            ) : null}

            {isAdminOrLead || selectedItem.current_holder_id === profile?.id ? (
              <View>
                <Text className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">
                  Hand off to:
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {members
                    .filter((m) => m.id !== selectedItem.current_holder_id)
                    .slice(0, 5)
                    .map((m) => (
                      <Pressable
                        key={m.id}
                        className="items-center mr-4 min-w-[64px]"
                        onPress={() => handleHandoff(m)}
                      >
                        <View className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900 items-center justify-center mb-1">
                          <Text className="text-lg font-bold text-primary-600">
                            {m.full_name.charAt(0)}
                          </Text>
                        </View>
                        <Text className="text-xs text-gray-600 dark:text-gray-400 text-center" numberOfLines={1}>
                          {m.full_name.split(' ')[0]}
                        </Text>
                      </Pressable>
                    ))}
                </ScrollView>
              </View>
            ) : null}

            {isAdminOrLead ? (
              <Button title="Retire Equipment" variant="danger" onPress={handleRetire} />
            ) : null}
          </View>

          {/* Handoff History */}
          <Text className="text-lg font-bold text-gray-900 dark:text-white mb-3">
            Handoff History
          </Text>
          {handoffHistory.length === 0 ? (
            <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
              <Text className="text-gray-500 dark:text-gray-400">
                No handoffs yet. This equipment hasn&apos;t been transferred.
              </Text>
            </View>
          ) : (
            handoffHistory.map((h) => (
              <HandoffRow key={h.id} handoff={h} />
            ))
          )}
          <View className="h-8" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function HandoffRow({ handoff }: { handoff: EquipmentHandoff }) {
  const date = new Date(handoff.handed_off_at);
  return (
    <View className="flex-row items-start bg-white dark:bg-gray-800 rounded-xl p-3 mb-2">
      <View className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 items-center justify-center mr-3">
        <Ionicons name="swap-horizontal" size={16} color="#6B7280" />
      </View>
      <View className="flex-1">
        <Text className="text-sm text-gray-900 dark:text-white">
          {handoff.from_user?.full_name ?? 'Available'} → {handoff.to_user?.full_name ?? 'Returned'}
        </Text>
        {handoff.notes ? (
          <Text className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{handoff.notes}</Text>
        ) : null}
        <Text className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}
