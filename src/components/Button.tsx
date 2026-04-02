import { Pressable, Text, ActivityIndicator } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  isLoading?: boolean;
  disabled?: boolean;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  isLoading = false,
  disabled = false,
}: ButtonProps) {
  const baseClasses = 'min-h-[48px] px-6 py-3 rounded-xl items-center justify-center flex-row';

  const variantClasses = {
    primary: 'bg-primary-600 active:bg-primary-700',
    secondary: 'bg-gray-200 dark:bg-gray-700 active:bg-gray-300',
    danger: 'bg-red-500 active:bg-red-600',
    ghost: 'bg-transparent active:bg-gray-100 dark:active:bg-gray-800',
  };

  const textClasses = {
    primary: 'text-white',
    secondary: 'text-gray-900 dark:text-white',
    danger: 'text-white',
    ghost: 'text-primary-600 dark:text-primary-400',
  };

  return (
    <Pressable
      className={`${baseClasses} ${variantClasses[variant]} ${disabled || isLoading ? 'opacity-50' : ''}`}
      onPress={onPress}
      disabled={disabled || isLoading}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#fff' : '#4F46E5'} />
      ) : (
        <Text className={`text-base font-semibold ${textClasses[variant]}`}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
