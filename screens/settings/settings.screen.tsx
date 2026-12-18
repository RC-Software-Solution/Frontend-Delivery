import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useActionQueue } from '@/hooks/useActionQueue';
import { authService } from '@/services';
import { setQueueUser, waitingCount } from '@/services/delivery/actionQueue';
import { UNDO_MS } from '@/services/delivery/failReasons';
import { clearDeliveryStorage } from '@/services/delivery/selection';
import { useSettings, useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, status, touch } from '@/theme';

function Option({ title, help, checked, onPress }: { title: string; help?: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={help ? `${title}. ${help}` : title}
      accessibilityState={{ checked }}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min, padding: space.md, borderRadius: radius.md,
        backgroundColor: checked ? color.brandSoft : color.surface, borderWidth: 2, borderColor: checked ? color.brandStrong : color.field,
      }}
    >
      <Ionicons name={checked ? 'radio-button-on' : 'radio-button-off'} size={26} color={checked ? color.brandStrong : color.muted} />
      <View style={{ flex: 1, gap: space.xs }}>
        <AppText weight="bold" tone={checked ? 'brand' : 'ink'}>{title}</AppText>
        {help ? <AppText variant="caption" tone="muted">{help}</AppText> : null}
      </View>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: color.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm, ...shadow.card }}>
      <AppText variant="title" weight="bold" accessibilityRole="header">{title}</AppText>
      {children}
    </View>
  );
}

/** Language, handover style, the account and a log out that never loses waiting updates (spec §6.7, P7). */
export default function SettingsScreen() {
  const t = useT();
  const { settings, update } = useSettings();
  const waiting = waitingCount(useActionQueue());
  const [name, setName] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let alive = true;
    authService.getCurrentUser().then((u) => alive && setName(u?.full_name ?? null)).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const logout = async () => {
    if (waiting > 0) {
      setBlocked(true);
      return;
    }
    setLeaving(true);
    try {
      await authService.logout();
      // Keeps rc_settings and every driver's queue (spec P7); only the session selection goes.
      await clearDeliveryStorage().catch(() => undefined);
      await setQueueUser(null);
      router.replace('/(routes)/login');
    } finally {
      setLeaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView contentContainerStyle={{ padding: space.md, gap: space.md, paddingBottom: space.xl }}>
        <AppText variant="h1" weight="bold" accessibilityRole="header">{t('settings.title')}</AppText>
        <Section title={t('settings.language')}>
          <Option title={t('settings.english')} checked={settings.language === 'en'} onPress={() => update({ language: 'en' })} />
          <Option title={t('settings.sinhala')} checked={settings.language === 'si'} onPress={() => update({ language: 'si' })} />
        </Section>
        <Section title={t('settings.handover')}>
          <Option title={t('settings.twoStep')} help={t('settings.twoStepHelp')} checked={settings.handover === 'two_step'} onPress={() => update({ handover: 'two_step' })} />
          <Option
            title={t('settings.oneTap')}
            help={t('settings.oneTapHelp', { seconds: UNDO_MS / 1000 })}
            checked={settings.handover === 'one_tap'}
            onPress={() => update({ handover: 'one_tap' })}
          />
        </Section>
        <Section title={name ? t('settings.account', { name }) : t('settings.logout')}>
          <AppButton title={t('settings.logout')} variant="outline" icon="log-out-outline" loading={leaving} onPress={logout} />
          {blocked && waiting > 0 ? (
            <View accessibilityRole="alert" style={{ backgroundColor: status.waiting.bg, borderRadius: radius.md, padding: space.md, borderLeftWidth: 6, borderLeftColor: color.attention }}>
              <AppText weight="bold" style={{ color: status.waiting.fg }}>{t('settings.logoutBlocked', { count: waiting })}</AppText>
            </View>
          ) : null}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
