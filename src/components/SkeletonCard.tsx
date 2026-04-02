import { useEffect, useRef } from 'react';
import { View, Animated } from 'react-native';

/** Animated loading skeleton placeholder for list items */
export function SkeletonCard() {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{ opacity }}
      className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-3 flex-row items-center"
    >
      {/* Avatar placeholder */}
      <View className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700" />
      {/* Text lines placeholder */}
      <View className="flex-1 ml-3">
        <View className="w-3/4 h-4 rounded bg-gray-200 dark:bg-gray-700 mb-2" />
        <View className="w-1/2 h-3 rounded bg-gray-200 dark:bg-gray-700" />
      </View>
    </Animated.View>
  );
}
