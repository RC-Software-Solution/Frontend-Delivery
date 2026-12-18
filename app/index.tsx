import { authService } from '@/services';
import { Redirect } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { color } from '@/theme';

type Target = '/(routes)/login' | '/(tabs)';

export default function Index() {
  const [target, setTarget] = useState<Target | null>(null);

  useEffect(() => {
    let alive = true;
    authService
      .isAuthenticated()
      .then((ok) => alive && setTarget(ok ? '/(tabs)' : '/(routes)/login'))
      .catch(() => alive && setTarget('/(routes)/login'));
    return () => { alive = false; };
  }, []);

  if (!target) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: color.bg }}>
        <ActivityIndicator size="large" color={color.brandStrong} />
      </View>
    );
  }
  return <Redirect href={target} />;
}
