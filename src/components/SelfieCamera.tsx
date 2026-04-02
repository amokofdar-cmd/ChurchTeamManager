import { useState } from 'react';
import { View, Text, Pressable, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SelfieCameraProps {
  /** Called when user confirms a photo */
  onAccept: (uri: string, base64: string) => void;
  /** Called when user dismisses the camera */
  onCancel: () => void;
  /** The photo URI after capture */
  photoUri: string | null;
  /** Whether a photo is being captured */
  isCapturing: boolean;
  /** Trigger the front camera */
  onCapture: () => void;
  /** Trigger gallery picker */
  onPickGallery?: () => void;
  /** Clear current photo for retake */
  onRetake: () => void;
  /** The base64 data (passed through for onAccept) */
  base64: string | null;
}

/**
 * Full-screen selfie camera overlay with capture, preview, retake, and confirm controls.
 * Uses expo-image-picker under the hood (managed via usePhotoCapture hook).
 */
export function SelfieCamera({
  onAccept,
  onCancel,
  photoUri,
  isCapturing,
  onCapture,
  onPickGallery,
  onRetake,
  base64,
}: SelfieCameraProps) {
  if (isCapturing) {
    return (
      <View className="absolute inset-0 bg-black z-50 items-center justify-center">
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text className="text-white text-lg mt-4">Opening camera...</Text>
      </View>
    );
  }

  // Preview mode: show captured photo with retake/use buttons
  if (photoUri) {
    return (
      <View className="absolute inset-0 bg-black z-50">
        <Image
          source={{ uri: photoUri }}
          className="flex-1"
          resizeMode="cover"
        />
        {/* Bottom controls */}
        <View className="absolute bottom-0 left-0 right-0 pb-12 pt-6 px-6 bg-black/60">
          <Text className="text-white text-center text-lg font-semibold mb-4">
            Use this photo?
          </Text>
          <View className="flex-row justify-center gap-6">
            <Pressable
              onPress={onRetake}
              className="flex-row items-center bg-gray-700 rounded-full px-6 py-3 min-w-[44px] min-h-[44px]"
              accessibilityLabel="Retake photo"
            >
              <Ionicons name="refresh" size={22} color="#FFFFFF" />
              <Text className="text-white text-base font-medium ml-2">Retake</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (base64) onAccept(photoUri, base64);
              }}
              className="flex-row items-center bg-green-600 rounded-full px-6 py-3 min-w-[44px] min-h-[44px]"
              accessibilityLabel="Use this photo"
            >
              <Ionicons name="checkmark" size={22} color="#FFFFFF" />
              <Text className="text-white text-base font-medium ml-2">Use Photo</Text>
            </Pressable>
          </View>
        </View>
        {/* Top cancel button */}
        <Pressable
          onPress={onCancel}
          className="absolute top-14 left-4 w-11 h-11 rounded-full bg-black/50 items-center justify-center"
          accessibilityLabel="Cancel"
        >
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </Pressable>
      </View>
    );
  }

  // Initial state: prompt to take selfie
  return (
    <View className="absolute inset-0 bg-black z-50 items-center justify-center">
      <View className="items-center px-8">
        <View className="w-24 h-24 rounded-full bg-gray-800 items-center justify-center mb-6">
          <Ionicons name="camera" size={48} color="#FFFFFF" />
        </View>
        <Text className="text-white text-xl font-bold text-center mb-2">
          Take a Selfie
        </Text>
        <Text className="text-gray-400 text-center mb-8">
          Snap a quick selfie to confirm your attendance
        </Text>
        <Pressable
          onPress={onCapture}
          className="w-20 h-20 rounded-full bg-white items-center justify-center mb-6"
          accessibilityLabel="Take selfie"
        >
          <View className="w-16 h-16 rounded-full bg-primary-600 items-center justify-center">
            <Ionicons name="camera" size={32} color="#FFFFFF" />
          </View>
        </Pressable>
        {onPickGallery ? (
          <Pressable
            onPress={onPickGallery}
            className="mt-4 flex-row items-center min-w-[44px] min-h-[44px] justify-center"
            accessibilityLabel="Choose from gallery"
          >
            <Ionicons name="images-outline" size={20} color="#9CA3AF" />
            <Text className="text-gray-400 text-base ml-2">Choose from Gallery</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onCancel}
          className="mt-4 min-w-[44px] min-h-[44px] items-center justify-center"
          accessibilityLabel="Cancel clock-in"
        >
          <Text className="text-gray-400 text-base">Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}
