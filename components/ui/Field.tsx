import React from 'react';
import { TextInput, TextInputProps, View } from 'react-native';
import { color, radius, space, touch, type } from '@/theme';
import { AppText } from './AppText';

/** A labelled 56 dp text field; the label is also its accessible name. `right` holds an accessory (show password). */
export function Field({ label, error, right, ...input }: TextInputProps & { label: string; error?: string; right?: React.ReactNode }) {
  return (
    <View style={{ gap: space.xs }}>
      <AppText weight="bold">{label}</AppText>
      <View
        style={{
          flexDirection: 'row', alignItems: 'center', minHeight: touch.min, backgroundColor: color.field, borderRadius: radius.md,
          borderWidth: 2, borderColor: error ? color.danger : color.border,
        }}
      >
        <TextInput
          placeholderTextColor={color.subtle}
          accessibilityLabel={label}
          {...input}
          style={{ flex: 1, minHeight: touch.min, paddingHorizontal: space.md, fontSize: type.body, color: color.ink }}
        />
        {right}
      </View>
      {error ? <AppText variant="caption" weight="bold" tone="danger">{error}</AppText> : null}
    </View>
  );
}
