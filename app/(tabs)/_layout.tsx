import { Tabs } from 'expo-router';
import React from 'react';
import { TabBar } from '@/components/tabBar/tabBar';
import { useUnpaidCount } from '@/hooks/useUnpaidCount';

export default function TabsLayout() {
  const unpaid = useUnpaidCount();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} badges={{ 'pendingPayments/index': unpaid }} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="pendingPayments/index" />
      <Tabs.Screen name="settings/index" />
    </Tabs>
  );
}
