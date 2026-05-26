import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ConfigProvider } from '@/store/config-store';
import { HistoryProvider } from '@/store/history-store';
import { OrderProvider } from '@/store/order-store';

export default function RootLayout() {
  useKeepAwake();
  const colorScheme = useColorScheme();
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <ConfigProvider>
          <OrderProvider>
            <HistoryProvider>
              <AnimatedSplashOverlay />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="tisch/[id]" />
                <Stack.Screen name="bezahlen" />
                <Stack.Screen name="verlauf" />
                <Stack.Screen name="konfiguration" />
              </Stack>
            </HistoryProvider>
          </OrderProvider>
        </ConfigProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}