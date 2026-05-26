import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { BavColors } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1.5,
          borderTopColor: BavColors.ink,
        },
        tabBarActiveTintColor: BavColors.blue,
        tabBarInactiveTintColor: BavColors.inkSoft,
        tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Bestellen',
          tabBarIcon: () => <TabIcon label="🍺" />,
        }}
      />
      <Tabs.Screen
        name="tische"
        options={{
          title: 'Tische',
          tabBarIcon: () => <TabIcon label="▦" />,
        }}
      />
      <Tabs.Screen
        name="kasse"
        options={{
          title: 'Bonieren',
          tabBarIcon: () => <TabIcon label="↑" />,
        }}
      />
    </Tabs>
  );
}

function TabIcon({ label }: { label: string }) {
  return <Text style={{ fontSize: 20 }}>{label}</Text>;
}