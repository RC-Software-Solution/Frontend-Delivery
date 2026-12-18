import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { TextBox } from '@/components/ui/TextBox';
import { MAX_REASON, PRESET_REASONS } from '@/services/delivery/failReasons';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, space, touch } from '@/theme';

/**
 * Failed always asks for a reason first (spec C8). A preset fills the box with its translated label but
 * sends the English text; anything typed is sent as typed, trimmed. Nothing is sent until Mark failed.
 * The parent gives it a `key` per order, so every opening starts empty.
 */
export function FailSheet({ visible, name, onSubmit, onBack }: { visible: boolean; name: string; onSubmit: (reason: string) => void; onBack: () => void }) {
  const t = useT();
  const [text, setText] = useState('');
  const [preset, setPreset] = useState<{ label: string; sent: string } | null>(null);

  const reason = preset && text === preset.label ? preset.sent : text.trim();

  return (
    <Sheet visible={visible} onClose={onBack} testID="fail-sheet">
      <AppText variant="title" weight="bold">{t('fail.title')}</AppText>
      <AppText tone="muted">{name}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {PRESET_REASONS.map((r) => {
          const label = t(r.key);
          const selected = preset?.sent === r.sent && text === label;
          return (
            <Pressable
              key={r.key}
              onPress={() => { setPreset({ label, sent: r.sent }); setText(label); }}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              style={{
                minHeight: touch.min, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center',
                backgroundColor: selected ? color.ink : color.field,
              }}
            >
              <AppText weight="bold" tone={selected ? 'onInk' : 'ink'}>{label}</AppText>
            </Pressable>
          );
        })}
      </View>
      <TextBox
        testID="fail-reason-input"
        value={text}
        onChangeText={setText}
        maxLength={MAX_REASON}
        placeholder={t('fail.placeholder')}
        accessibilityLabel={t('fail.placeholder')}
      />
      <AppButton title={t('fail.submit')} variant="danger" size="lg" disabled={!reason} onPress={() => onSubmit(reason)} />
      <AppButton title={t('common.back')} variant="outline" onPress={onBack} />
    </Sheet>
  );
}
