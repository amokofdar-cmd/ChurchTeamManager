import { useState, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useCameraPermissions } from 'expo-camera';
import { compressImage } from '../utils/imageCompression';

export interface PhotoResult {
  uri: string;
  base64: string;
}

export interface UsePhotoCaptureReturn {
  photo: PhotoResult | null;
  isCapturing: boolean;
  hasPermission: boolean | null;
  requestPermission: () => Promise<boolean>;
  takeSelfie: () => Promise<PhotoResult | null>;
  pickFromGallery: () => Promise<PhotoResult | null>;
  clearPhoto: () => void;
}

export function usePhotoCapture(): UsePhotoCaptureReturn {
  const [photo, setPhoto] = useState<PhotoResult | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const hasPermission = cameraPermission?.granted ?? null;

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const result = await requestCameraPermission();
    if (!result.granted) {
      Alert.alert(
        'Camera Permission Required',
        'Please enable camera access in your device settings to take a selfie for clock-in.',
        [{ text: 'OK' }]
      );
    }
    return result.granted;
  }, [requestCameraPermission]);

  const takeSelfie = useCallback(async (): Promise<PhotoResult | null> => {
    setIsCapturing(true);
    try {
      // Ensure we have camera permission
      if (!cameraPermission?.granted) {
        const permResult = await requestCameraPermission();
        if (!permResult.granted) {
          return null;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        cameraType: ImagePicker.CameraType.front,
        allowsEditing: false,
        quality: 1, // Full quality — compressImage handles compression
        base64: true,
        mediaTypes: ['images'],
      });

      if (result.canceled || !result.assets?.[0]) {
        return null;
      }

      const asset = result.assets[0];
      if (!asset.base64) {
        Alert.alert('Error', 'Failed to capture photo data');
        return null;
      }

      // Compress before returning
      const compressed = await compressImage(asset.uri);
      const photoResult: PhotoResult = {
        uri: compressed.uri,
        base64: compressed.base64,
      };
      setPhoto(photoResult);
      return photoResult;
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
      return null;
    } finally {
      setIsCapturing(false);
    }
  }, [cameraPermission, requestCameraPermission]);

  const pickFromGallery = useCallback(async (): Promise<PhotoResult | null> => {
    setIsCapturing(true);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Gallery Permission Required',
          'Please enable photo library access in your device settings.'
        );
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 1, // Full quality — compressImage handles compression
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return null;
      }

      const asset = result.assets[0];
      if (!asset.base64) {
        Alert.alert('Error', 'Failed to read photo data');
        return null;
      }

      // Compress before returning
      const compressed = await compressImage(asset.uri);
      const photoResult: PhotoResult = {
        uri: compressed.uri,
        base64: compressed.base64,
      };
      setPhoto(photoResult);
      return photoResult;
    } catch (error) {
      Alert.alert('Error', 'Failed to pick photo. Please try again.');
      return null;
    } finally {
      setIsCapturing(false);
    }
  }, []);

  const clearPhoto = useCallback(() => {
    setPhoto(null);
  }, []);

  return {
    photo,
    isCapturing,
    hasPermission,
    requestPermission,
    takeSelfie,
    pickFromGallery,
    clearPhoto,
  };
}
