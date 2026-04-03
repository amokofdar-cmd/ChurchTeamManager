import { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useAuthStore } from '../../src/stores/authStore';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn, isLoading, error, clearError } = useAuthStore();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) return;
    try {
      await signIn(email.trim(), password);
    } catch {
      // Error handled by store
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow justify-center px-6 py-8"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-8">
            <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Welcome back
            </Text>
            <Text className="text-base text-gray-500 dark:text-gray-400">
              Sign in to manage your team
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

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Your password"
            secureTextEntry
            autoComplete="password"
          />

          <View className="mb-4">
            <Link href="/auth/forgot-password" asChild>
              <Pressable>
                <Text className="text-sm text-primary-600 dark:text-primary-400 text-right">
                  Forgot password?
                </Text>
              </Pressable>
            </Link>
          </View>

          <Button
            title="Sign In"
            onPress={handleLogin}
            isLoading={isLoading}
            disabled={!email.trim() || !password.trim()}
          />

          <View className="flex-row items-center justify-center mt-6">
            <Text className="text-gray-500 dark:text-gray-400">
              Don&apos;t have an account?{' '}
            </Text>
            <Link href="/auth/register" asChild>
              <Pressable>
                <Text className="text-primary-600 dark:text-primary-400 font-semibold">
                  Sign Up
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
