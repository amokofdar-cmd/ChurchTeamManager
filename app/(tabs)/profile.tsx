import { useState, useEffect } from 'react';
import { View, Text, ScrollView, Image, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { updateProfile } from '../../src/services/profiles';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { RoleBadge } from '../../src/components/RoleBadge';

type ThemeMode = 'light' | 'dark' | 'system';

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
  { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
];

export default function ProfileScreen() {
  const { profile, signOut, refreshProfile } = useAuthStore();
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);

  // Fix: Sync form state when profile changes externally (e.g., refresh)
  useEffect(() => {
    if (!isEditing && profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone ?? '');
    }
  }, [profile, isEditing]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await updateProfile(profile.id, {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      await refreshProfile();
      setIsEditing(false);
    } catch (err) {
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  if (!profile) return null;

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-900" edges={['top']}>
      <ScrollView className="flex-1 px-4 pt-4">
        {/* Avatar and Name */}
        <View className="items-center mb-6">
          {profile.avatar_url ? (
            <Image
              source={{ uri: profile.avatar_url }}
              className="w-24 h-24 rounded-full bg-gray-200 mb-3"
            />
          ) : (
            <View className="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900 items-center justify-center mb-3">
              <Text className="text-3xl font-bold text-primary-600 dark:text-primary-300">
                {profile.full_name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          {!isEditing ? (
            <>
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                {profile.full_name}
              </Text>
              <View className="mt-2">
                <RoleBadge role={profile.role} />
              </View>
              {profile.phone ? (
                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {profile.phone}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>

        {/* Edit Form */}
        {isEditing ? (
          <View className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4">
            <Input
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Your full name"
            />
            <Input
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="Your phone number"
              keyboardType="phone-pad"
            />
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={() => {
                    setIsEditing(false);
                    setFullName(profile.full_name);
                    setPhone(profile.phone ?? '');
                  }}
                />
              </View>
              <View className="flex-1">
                <Button title="Save" onPress={handleSave} isLoading={saving} />
              </View>
            </View>
          </View>
        ) : (
          <View className="bg-white dark:bg-gray-800 rounded-xl mb-4">
            <Pressable
              className="flex-row items-center p-4 border-b border-gray-100 dark:border-gray-700"
              onPress={() => setIsEditing(true)}
            >
              <Ionicons name="create-outline" size={22} color="#4F46E5" />
              <Text className="flex-1 ml-3 text-base text-gray-900 dark:text-white">
                Edit Profile
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
            </Pressable>
          </View>
        )}

        {/* Theme Setting */}
        <View className="mb-2">
          <Text className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2 px-1">
            Appearance
          </Text>
        </View>
        <View className="bg-white dark:bg-gray-800 rounded-xl mb-4 overflow-hidden">
          {THEME_OPTIONS.map((option, index) => (
            <Pressable
              key={option.value}
              className={`flex-row items-center p-4 ${
                index < THEME_OPTIONS.length - 1
                  ? 'border-b border-gray-100 dark:border-gray-700'
                  : ''
              }`}
              onPress={() => setTheme(option.value)}
            >
              <Ionicons
                name={option.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={theme === option.value ? '#4F46E5' : '#9CA3AF'}
              />
              <Text
                className={`flex-1 ml-3 text-base ${
                  theme === option.value
                    ? 'text-primary-600 dark:text-primary-400 font-semibold'
                    : 'text-gray-900 dark:text-white'
                }`}
              >
                {option.label}
              </Text>
              {theme === option.value ? (
                <Ionicons name="checkmark-circle" size={22} color="#4F46E5" />
              ) : null}
            </Pressable>
          ))}
        </View>

        {/* Account Section */}
        <View className="bg-white dark:bg-gray-800 rounded-xl mb-8">
          <Pressable
            className="flex-row items-center p-4"
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={22} color="#EF4444" />
            <Text className="flex-1 ml-3 text-base text-red-500">
              Sign Out
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
