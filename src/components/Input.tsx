import { View, Text, TextInput, type TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
}

export function Input({ label, error, ...props }: InputProps) {
  return (
    <View className="mb-4">
      <Text className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
        {label}
      </Text>
      <TextInput
        className={`min-h-[48px] px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-base text-gray-900 dark:text-white border ${
          error ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'
        }`}
        placeholderTextColor="#9CA3AF"
        accessibilityLabel={label}
        {...props}
      />
      {error ? (
        <Text className="text-sm text-red-500 mt-1">{error}</Text>
      ) : null}
    </View>
  );
}
