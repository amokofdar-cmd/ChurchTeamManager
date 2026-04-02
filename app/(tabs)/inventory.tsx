import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../../src/components/EmptyState';

export default function InventoryScreen() {
  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">Inventory</Text>
      </View>
      <EmptyState
        icon="cube-outline"
        title="No equipment tracked"
        description="Track every piece of gear with photos and handoff history. Know who has what, always."
        actionLabel="Coming in Phase 2"
      />
    </SafeAreaView>
  );
}
