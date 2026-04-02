# Expo SDK 52+ / Router v4 / NativeWind v4 — Research Notes

Source: Context7 MCP documentation lookup

## Expo SDK 52+ Setup

### Create Project
```bash
npx create-expo-app@latest ChurchTeamManager
cd ChurchTeamManager
```

### app.json / app.config.ts Key Config
```json
{
  "expo": {
    "name": "ChurchTeamManager",
    "slug": "church-team-manager",
    "scheme": "churchteam",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "splash": { "image": "./assets/splash.png", "resizeMode": "contain" },
    "plugins": [
      "expo-router",
      ["expo-camera", { "cameraPermission": "Allow camera for selfie clock-in and equipment photos" }],
      ["expo-image-picker", { "photosPermission": "Allow photo access for equipment and profile photos" }]
    ]
  }
}
```

### Key Packages
```bash
npx expo install expo-router expo-camera expo-image-picker expo-file-system
npx expo install react-native-safe-area-context react-native-screens
npx expo install expo-linking expo-constants expo-status-bar
```

---

## Expo Router v4 (File-Based Routing)

### Directory Structure
```
app/
  _layout.tsx          # Root layout (providers, auth guard)
  index.tsx            # Redirect to (tabs) or (auth)
  (auth)/
    _layout.tsx        # Auth group layout (no tabs)
    login.tsx          # /login
    register.tsx       # /register
    forgot-password.tsx
  (tabs)/
    _layout.tsx        # Tab navigator layout
    index.tsx          # Dashboard tab
    events/
      _layout.tsx      # Stack for events
      index.tsx        # Event list
      [id].tsx         # Event detail
      new.tsx          # Create event
    inventory/
      _layout.tsx
      index.tsx        # Equipment list
      [id].tsx         # Equipment detail
    team/
      _layout.tsx
      index.tsx        # Team directory
      [id].tsx         # Member profile
    analytics/
      index.tsx        # Analytics dashboard
```

### Root Layout Pattern
```tsx
// app/_layout.tsx
import { Stack } from 'expo-router';
import { AuthProvider } from '@/context/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </AuthProvider>
  );
}
```

### Tab Layout
```tsx
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#4F46E5' }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} /> }} />
      <Tabs.Screen name="events" options={{ title: 'Events', tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} /> }} />
      <Tabs.Screen name="inventory" options={{ title: 'Inventory', tabBarIcon: ({ color }) => <Ionicons name="cube" size={24} color={color} /> }} />
      <Tabs.Screen name="team" options={{ title: 'Team', tabBarIcon: ({ color }) => <Ionicons name="people" size={24} color={color} /> }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analytics', tabBarIcon: ({ color }) => <Ionicons name="bar-chart" size={24} color={color} /> }} />
    </Tabs>
  );
}
```

### Navigation
```tsx
import { router } from 'expo-router';

router.push('/events/new');           // Push screen
router.replace('/(tabs)');            // Replace (no back)
router.back();                        // Go back
<Link href="/events/123">View</Link>  // Declarative link
```

### Typed Routes
```json
// tsconfig.json
{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }
```

Enable in app.json: `"experiments": { "typedRoutes": true }`

---

## NativeWind v4 (Tailwind CSS for React Native)

### Installation
```bash
npx expo install nativewind tailwindcss react-native-css-interop
```

### tailwind.config.js
```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#4F46E5', 50: '#EEF2FF', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA' },
        surface: { DEFAULT: '#FFFFFF', dark: '#1A1A2E' },
      },
    },
  },
  plugins: [],
  darkMode: 'class',
};
```

### babel.config.js (Combined with Reanimated)
```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }]],
    plugins: ['react-native-reanimated/plugin'], // Must be last
  };
};
```

### metro.config.js
```js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: './global.css' });
```

### global.css
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Import in Root Layout
```tsx
// app/_layout.tsx
import '../global.css';
```

### Usage
```tsx
import { View, Text, Pressable } from 'react-native';

export function Button({ label }: { label: string }) {
  return (
    <Pressable className="bg-primary px-6 py-3 rounded-xl active:opacity-80">
      <Text className="text-white text-center font-semibold text-lg">{label}</Text>
    </Pressable>
  );
}
```

### Dark Mode
```tsx
<View className="bg-white dark:bg-gray-900">
  <Text className="text-gray-900 dark:text-white">Content</Text>
</View>
```

Toggle with `useColorScheme()` from `nativewind`.

---

## Expo Camera

```bash
npx expo install expo-camera
```

```tsx
import { CameraView, useCameraPermissions } from 'expo-camera';

function SelfieCamera() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const takeSelfie = async () => {
    const photo = await cameraRef.current?.takePictureAsync({
      quality: 0.7,
      base64: true,
    });
    // photo.uri, photo.base64
  };

  if (!permission?.granted) {
    return <Button title="Grant Camera Access" onPress={requestPermission} />;
  }

  return (
    <CameraView ref={cameraRef} facing="front" style={{ flex: 1 }}>
      <Pressable onPress={takeSelfie}>Take Selfie</Pressable>
    </CameraView>
  );
}
```

## Expo Image Picker

```bash
npx expo install expo-image-picker
```

```tsx
import * as ImagePicker from 'expo-image-picker';

const pickImage = async () => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (!result.canceled) {
    const uri = result.assets[0].uri;
  }
};

const takePhoto = async () => {
  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    quality: 0.7,
  });
  if (!result.canceled) {
    const uri = result.assets[0].uri;
  }
};
```
