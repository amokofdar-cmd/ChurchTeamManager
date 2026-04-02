import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <View className="bg-amber-500 px-4 py-2 flex-row items-center justify-center">
      <Ionicons name="cloud-offline" size={16} color="#fff" />
      <Text className="text-white text-sm font-medium ml-2">
        You&apos;re offline. Changes will sync when reconnected.
      </Text>
    </View>
  );
}
