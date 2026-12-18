import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { Area, DeliverySession, ErrorUtils, locationService, menuApi } from '@/services';
import { pickSession } from '@/services/delivery/areaOverview';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, touch } from '@/theme';

const isOffline = (e: any) => e?.status === 0 && e?.code === 'NETWORK_ERROR';

/** Take a free area or release one of mine, per meal (spec §6.1). Take and Release are separate 56 dp buttons. */
export default function ManageAreasScreen() {
  const t = useT();
  const [sessions, setSessions] = useState<DeliverySession[] | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const [chosenId, setChosenId] = useState<number | null>(params.sessionId ? Number(params.sessionId) : null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    try {
      const [list, all] = await Promise.all([menuApi.getMyDeliverySessions(), locationService.getAreas()]);
      if (seq !== loadSeq.current) return;
      setSessions(list);
      setAreas(all);
      setError(null);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const session = sessions ? pickSession(sessions, chosenId) : null;
  const nameOf = (id: number) => areas.find((a) => Number(a.area_id) === id)?.area_name ?? String(id);
  const mine = session?.mine ?? [];
  const taken = (session?.taken ?? []).filter((id) => !mine.includes(id));
  const free = areas.map((a) => Number(a.area_id)).filter((id) => !mine.includes(id) && !taken.includes(id));

  const change = async (areaId: number, next: number[], errorKey: 'manage.takeError' | 'manage.releaseError') => {
    if (!session) return;
    setBusy(areaId);
    try {
      await menuApi.setMyDeliveryAreas(session.id, next);
    } catch (e) {
      Alert.alert(t(errorKey), ErrorUtils.getErrorMessage(e));
    } finally {
      setBusy(null);
      await load();
    }
  };

  const row = (id: number, action?: { label: string; variant: 'primary' | 'outline'; onPress: () => void }) => (
    <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.min }}>
      <AppText weight="bold" style={{ flex: 1 }}>{nameOf(id)}</AppText>
      {action ? (
        <AppButton
          title={action.label}
          variant={action.variant}
          loading={busy === id}
          disabled={busy !== null && busy !== id}
          accessibilityLabel={`${action.label} ${nameOf(id)}`}
          onPress={action.onPress}
        />
      ) : null}
    </View>
  );

  const group = (title: string, children: React.ReactNode) => (
    <View style={{ backgroundColor: color.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm, ...shadow.card }}>
      <AppText variant="title" weight="bold" accessibilityRole="header">{title}</AppText>
      {children}
    </View>
  );

  let body: React.ReactNode;
  if (!sessions && !error) {
    body = (
      <View style={{ gap: space.md }}>
        <Skeleton height={120} />
        <Skeleton height={180} />
      </View>
    );
  } else if (!sessions) {
    body = (
      <EmptyState
        tone="error"
        icon="cloud-offline-outline"
        title={t('areas.loadError')}
        message={t(isOffline(error) ? 'common.offline' : 'common.serverError')}
        actionLabel={t('common.tryAgain')}
        onAction={load}
      />
    );
  } else if (!session) {
    body = <EmptyState icon="calendar-outline" title={t('areas.noSession')} actionLabel={t('common.refresh')} onAction={load} />;
  } else {
    body = (
      <>
        {sessions.length > 1 ? (
          <View style={{ flexDirection: 'row', backgroundColor: color.field, borderRadius: radius.pill, padding: space.xs }}>
            {sessions.map((s) => {
              const selected = s.id === session.id;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setChosenId(s.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t(`meal.${s.meal_time}`)}
                  accessibilityState={{ selected }}
                  style={{ flex: 1, minHeight: touch.min - space.sm, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? color.brand : 'transparent' }}
                >
                  <AppText weight="bold" tone={selected ? 'onBrand' : 'ink'} numberOfLines={1}>{t(`meal.${s.meal_time}`)}</AppText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {group(
          t('manage.mine'),
          mine.length
            ? mine.map((id) => row(id, mine.length > 1
              ? { label: t('manage.release'), variant: 'outline', onPress: () => change(id, mine.filter((m) => m !== id), 'manage.releaseError') }
              : undefined))
            : <AppText tone="muted">{t('areas.noAreas')}</AppText>,
        )}
        {free.length ? group(t('manage.free'), free.map((id) => row(id, { label: t('manage.take'), variant: 'primary', onPress: () => change(id, [...mine, id], 'manage.takeError') }))) : null}
        {taken.length ? group(t('manage.taken'), taken.map((id) => row(id))) : null}
      </>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm }}>
        <IconButton icon="chevron-back" label={t('common.back')} onPress={() => router.back()} />
        <AppText variant="h1" weight="bold" accessibilityRole="header" style={{ flex: 1 }}>{t('manage.title')}</AppText>
      </View>
      <ScrollView contentContainerStyle={{ padding: space.md, gap: space.md, paddingBottom: space.xl }}>{body}</ScrollView>
    </SafeAreaView>
  );
}
