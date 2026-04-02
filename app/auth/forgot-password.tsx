import { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useAuthStore } from '../../src/stores/authStore';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { resetPassword, isLoading, error, clearError } = useAuthStore();
  const router = useRouter();

  const handleReset = async () => {
    if (!email.trim()) return;
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch {
      // Error handled by store
    }
  };

  if (sent) {
    return (
      <SafeAreaView className="flex-1 bg-white dark:bg-gray-900 justify-center px-6">
        <View className="items-center">
          <View className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900 items-center justify-center mb-4">
            <Text className="text-3xl">✓</Text>
          </View>
          <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-2 text-center">
            Check your email
          </Text>
          <Text className="text-base text-gray-500 dark:text-gray-400 text-center mb-8">
            We sent a password reset link to {email}
          </Text>
          <Button title="Back to Sign In" onPress={() => router.replace('/auth/login')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="flex-1 justify-center px-6"
          keyboardShouldPersistTaps="handled"
        >
          <Pressable onPress={() => router.back()} className="mb-4">
            <Text className="text-primary-600 dark:text-primary-400">← Back</Text>
          </Pressable>

          <View className="mb-8">
            <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Reset password
            </Text>
            <Text className="text-base text-gray-500 dark:text-gray-400">
              Enter your email and we&apos;ll send you a reset link
            </Text>
          </View>

          {error ? (
            <Pressable
              onPress={clearError}
              className="bg-red-50 dark:bg-red-900/30 p-3 rounded-xl mb-4"
            >
              <Text className="text-red-600 dark:text-red-400 text-sm">{error}</Text>
            </Pressable>
          ) : null}

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@church.org"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <Button
            title="Send Reset Link"
            onPress={handleReset}
            isLoading={isLoading}
            disabled={!email.trim()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
