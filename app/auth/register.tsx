import { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { useAuthStore } from '../../src/stores/authStore';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState(false);
  const { signUp, isLoading, error, clearError } = useAuthStore();

  const passwordsMatch = password === confirmPassword;
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isValid = fullName.trim() && isValidEmail && password.length >= 6 && passwordsMatch;

  const handleRegister = async () => {
    if (!isValid || isLoading) return;
    try {
      await signUp(email.trim(), password, fullName.trim());
      setSuccess(true);
    } catch {
      // Error handled by store
    }
  };

  if (success) {
    return (
      <SafeAreaView className="flex-1 bg-white dark:bg-gray-900 items-center justify-center px-6">
        <View className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900 items-center justify-center mb-6">
          <Text className="text-4xl">✉️</Text>
        </View>
        <Text className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-3">
          Check your email
        </Text>
        <Text className="text-base text-gray-500 dark:text-gray-400 text-center mb-8">
          We sent a confirmation link to {email}. Tap it to activate your account, then sign in.
        </Text>
        <Link href="/auth/login" asChild>
          <Pressable className="bg-primary-600 rounded-xl px-8 py-4 min-h-[44px]">
            <Text className="text-white font-semibold text-base">Go to Sign In</Text>
          </Pressable>
        </Link>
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
          contentContainerClassName="grow justify-center px-6 py-8"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-8">
            <Text className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Join the team
            </Text>
            <Text className="text-base text-gray-500 dark:text-gray-400">
              Create your account to get started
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
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your full name"
            autoComplete="name"
          />

          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@church.org"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={email.length > 0 && !isValidEmail ? 'Please enter a valid email address' : undefined}
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Min. 6 characters"
            secureTextEntry
            autoComplete="new-password"
            error={password.length > 0 && password.length < 6 ? 'Password must be at least 6 characters' : undefined}
          />

          <Input
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Repeat your password"
            secureTextEntry
            error={confirmPassword.length > 0 && !passwordsMatch ? 'Passwords do not match' : undefined}
          />

          <Button
            title={isLoading ? 'Creating Account...' : 'Create Account'}
            onPress={handleRegister}
            isLoading={isLoading}
            disabled={!isValid || isLoading}
          />

          <View className="flex-row items-center justify-center mt-6 mb-4">
            <Text className="text-gray-500 dark:text-gray-400">
              Already have an account?{' '}
            </Text>
            <Link href="/auth/login" asChild>
              <Pressable className="min-h-[44px] justify-center">
                <Text className="text-primary-600 dark:text-primary-400 font-semibold">
                  Sign In
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
