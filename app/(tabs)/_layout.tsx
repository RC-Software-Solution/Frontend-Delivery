import { Tabs } from 'expo-router';
import React from 'react';
import { TabBar } from '@/components/tabBar/tabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="pendingPayments/index" />
      <Tabs.Screen name="settings/index" />
    </Tabs>
  );
}
