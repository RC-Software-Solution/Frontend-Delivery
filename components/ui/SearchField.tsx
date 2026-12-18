import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { TextInput, View } from 'react-native';
import { color, radius, space, touch, type } from '@/theme';

/** A 56 dp search box on the field grey; the placeholder is also its accessible name. */
export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (s: string) => void; placeholder: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch.min, backgroundColor: color.field, borderRadius: radius.pill, paddingHorizontal: space.md, gap: space.sm }}>
      <Ionicons name="search" size={22} color={color.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.subtle}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="while-editing"
        style={{ flex: 1, minHeight: touch.min, fontSize: type.body, color: color.ink }}
      />
    </View>
  );
}
