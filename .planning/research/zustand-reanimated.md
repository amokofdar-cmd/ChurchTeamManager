# Zustand + React Native Reanimated — Research Notes

Source: Context7 MCP documentation lookup

## Zustand

### Installation
```bash
npx expo install zustand
npx expo install @react-native-async-storage/async-storage  # for persistence
```

### Store Pattern (TypeScript)
```ts
import { create } from 'zustand'

interface AuthState {
  userId: string | null
  isAuthenticated: boolean
  login: (userId: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  userId: null,
  isAuthenticated: false,
  login: (userId) => set({ userId, isAuthenticated: true }),
  logout: () => set({ userId: null, isAuthenticated: false }),
}))
```

Note: Double invocation `create<State>()((set) => ...)` required for TypeScript.

### Selectors (Performance)
```ts
// Select slice, not whole store
const userId = useAuthStore((state) => state.userId)

// Multiple values: use useShallow
import { useShallow } from 'zustand/react/shallow'
const { userId, token } = useAuthStore(
  useShallow((state) => ({ userId: state.userId, token: state.token }))
)
```

### Persistence Middleware
```ts
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({ /* state + actions */ }),
    {
      name: 'app-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ theme: state.theme }), // exclude transient state
    }
  )
)
```

### Outside React Access
```ts
const token = useAuthStore.getState().token
```

### Best Practices
- One store per domain (auth, team, events, inventory)
- Always select slices, never subscribe to whole store
- Use `partialize` to exclude loading/error from persistence
- Co-locate actions with state in store definition

---

## React Native Reanimated 3

### Installation
```bash
npx expo install react-native-reanimated
```

### babel.config.js (CRITICAL)
```js
module.exports = function (api) {
  api.cache(true)
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'], // MUST be last
  }
}
```
Then: `npx expo start --clear`

### Core API
```ts
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withRepeat,
  withDelay,
  FadeIn, FadeOut,
  SlideInRight, SlideOutLeft,
  LinearTransition,
} from 'react-native-reanimated'
```

### Animated Styles
```ts
const opacity = useSharedValue(0)
opacity.value = withTiming(1, { duration: 600 })

const style = useAnimatedStyle(() => ({
  opacity: opacity.value,
}))

<Animated.View style={[styles.box, style]} />
```

### Layout Animations (Mount/Unmount)
```ts
<Animated.View
  entering={FadeIn.duration(400)}
  exiting={FadeOut.duration(300)}
  layout={LinearTransition.duration(300)}
/>
```

### Gesture Integration
```bash
npx expo install react-native-gesture-handler
```

Use `runOnJS` to call Zustand actions from worklets:
```ts
.onEnd(() => {
  runOnJS(handleDismiss)()
})
```

### Best Practices
- Plugin must be LAST in babel plugins array
- Clear Metro cache after babel changes
- Never read React state in useAnimatedStyle — use shared values
- Use `runOnJS` for JS function calls from worklets
- `withSpring` for gestures, `withTiming` for UI transitions
- `entering`/`exiting` props simpler than manual shared values
