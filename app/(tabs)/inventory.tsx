import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TextInput, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEquipmentStore } from '../../src/stores/equipmentStore';
import { useAuthStore } from '../../src/stores/authStore';
import { EquipmentCard } from '../../src/components/EquipmentCard';
import { EmptyState } from '../../src/components/EmptyState';
import type { Equipment, EquipmentCategory } from '../../src/types/database';

const CATEGORIES: (EquipmentCategory | null)[] = [null, 'Audio', 'Visual', 'Lighting', 'Furniture', 'Cables', 'Other'];

export default function InventoryScreen() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const isAdminOrLead = profile?.role === 'admin' || profile?.role === 'lead';
  const {
    isLoading, fetchEquipment, searchQuery, setSearchQuery,
    categoryFilter, setCategoryFilter, getFilteredItems,
  } = useEquipmentStore();

  useEffect(() => {
    fetchEquipment();
  }, []);

  const filteredItems = getFilteredItems();

  const renderItem = useCallback(
    ({ item }: { item: Equipment }) => (
      <EquipmentCard
        item={item}
        onPress={() => router.push(`/equipment/${item.id}`)}
      />
    ),
    []
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <View className="px-4 pt-4 pb-2">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">Inventory</Text>
          {isAdminOrLead ? (
            <Pressable
              className="w-10 h-10 rounded-full bg-primary-600 items-center justify-center"
              onPress={() => router.push('/equipment/new')}
              accessibilityLabel="Add equipment"
            >
              <Ionicons name="add" size={24} color="#fff" />
            </Pressable>
          ) : null}
        </View>

        {/* Search */}
        <View className="flex-row items-center bg-white dark:bg-gray-800 rounded-xl px-4 min-h-[48px] border border-gray-200 dark:border-gray-700 mb-3">
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            className="flex-1 ml-2 text-base text-gray-900 dark:text-white"
            placeholder="Search equipment..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={12}>
              <Ionicons name="close-circle" size={20} color="#9CA3AF" />
            </Pressable>
          ) : null}
        </View>

        {/* Category Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
          {CATEGORIES.map((cat) => (
            <Pressable
              key={cat ?? 'all'}
              className={`px-4 py-2 rounded-full mr-2 ${
                categoryFilter === cat
                  ? 'bg-primary-600'
                  : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
              }`}
              onPress={() => setCategoryFilter(cat)}
            >
              <Text
                className={`text-sm font-medium ${
                  categoryFilter === cat ? 'text-white' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {cat ?? 'All'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {filteredItems.length === 0 && !isLoading ? (
        <EmptyState
          icon="cube-outline"
          title={searchQuery || categoryFilter ? 'No matches' : 'No equipment yet'}
          description={
            searchQuery || categoryFilter
              ? 'Try adjusting your search or filters.'
              : 'Add your first piece of equipment to start tracking.'
          }
          actionLabel={isAdminOrLead ? 'Add Equipment' : undefined}
          onAction={isAdminOrLead ? () => router.push('/equipment/new') : undefined}
        />
      ) : (
        <FlatList
          data={filteredItems}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          refreshing={isLoading}
          onRefresh={fetchEquipment}
        />
      )}
    </SafeAreaView>
  );
}
