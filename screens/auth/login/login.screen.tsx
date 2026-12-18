import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Field } from '@/components/ui/Field';
import type { Language, StringKey } from '@/i18n/translate';
import { authService, ErrorUtils } from '@/services';
import { setQueueUser } from '@/services/delivery/actionQueue';
import { clearDeliveryStorage } from '@/services/delivery/selection';
import { getFcmToken } from '@/services/push/push.service';
import { useSettings, useT } from '@/services/settings/SettingsContext';
import { color, radius, space, status, touch } from '@/theme';

/** Server messages arrive in English; the known ones are shown in the driver's language. */
function messageFor(e: any): { key: StringKey } | { text: string } {
  const m = String(e?.message ?? '').toLowerCase();
  if (m.includes('delivery personnel') || m.includes('role')) return { key: 'login.notDriver' };
  if (m.includes('pending approval') || m.includes('not approved')) return { key: 'login.pending' };
  if (m.includes('deleted')) return { key: 'login.deleted' };
  if (m.includes('invalid credentials') || m.includes('invalid email') || e?.status === 401) return { key: 'login.invalid' };
  if (e?.status === 0 && e?.code === 'NETWORK_ERROR') return { key: 'common.offline' };
  return { text: ErrorUtils.getErrorMessage(e) };
}

export default function LoginScreen() {
  const t = useT();
  const { settings, update } = useSettings();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [missing, setMissing] = useState({ email: false, password: false });
  const [failure, setFailure] = useState<ReturnType<typeof messageFor> | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    const need = { email: !email.trim(), password: !password };
    setMissing(need);
    if (need.email || need.password) return;
    setFailure(null);
    setBusy(true);
    try {
      const response = await authService.login({ email: email.trim(), password, fcm_token: (await getFcmToken()) ?? '' });
      await clearDeliveryStorage().catch(() => undefined);
      // The driver's own offline queue (v2 A3)
      await setQueueUser(response.user?.id);
      router.replace('/(tabs)');
    } catch (e) {
      setFailure(messageFor(e));
    } finally {
      setBusy(false);
    }
  };

  const language = (lang: Language, label: string) => {
    const selected = settings.language === lang;
    return (
      <Pressable
        onPress={() => update({ language: lang })}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        style={{
          flex: 1, minHeight: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
          backgroundColor: selected ? color.brand : color.surface, borderWidth: selected ? 0 : 1, borderColor: color.border,
        }}
      >
        <AppText weight="bold" tone={selected ? 'onBrand' : 'ink'}>{label}</AppText>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled">
          <AppText variant="h1" weight="bold" accessibilityRole="header" style={{ marginTop: space.lg }}>{t('login.title')}</AppText>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            {language('en', t('settings.english'))}
            {language('si', t('settings.sinhala'))}
          </View>
          {failure ? (
            <View accessibilityRole="alert" style={{ backgroundColor: status.failed.bg, borderRadius: radius.md, padding: space.md }}>
              <AppText weight="bold" style={{ color: status.failed.fg }}>{'key' in failure ? t(failure.key) : failure.text}</AppText>
            </View>
          ) : null}
          <Field
            label={t('login.email')}
            value={email}
            onChangeText={(v) => { setEmail(v); setMissing((m) => ({ ...m, email: false })); }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            error={missing.email ? t('login.emailRequired') : undefined}
          />
          <Field
            label={t('login.password')}
            value={password}
            onChangeText={(v) => { setPassword(v); setMissing((m) => ({ ...m, password: false })); }}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            textContentType="password"
            autoComplete="password"
            onSubmitEditing={signIn}
            error={missing.password ? t('login.passwordRequired') : undefined}
            right={
              <Pressable
                onPress={() => setShowPassword((s) => !s)}
                accessibilityRole="button"
                accessibilityLabel={t(showPassword ? 'login.hidePassword' : 'login.showPassword')}
                style={{ minHeight: touch.min, minWidth: touch.min, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center' }}
              >
                <AppText weight="bold">{t(showPassword ? 'login.hide' : 'login.show')}</AppText>
              </Pressable>
            }
          />
          <AppButton title={t('login.submit')} size="lg" loading={busy} onPress={signIn} style={{ marginTop: space.sm }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
