import React from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { color, radius, space, touch, type } from '@/theme';

/** A multi-line text box on the field grey, rider sized. */
export function TextBox(props: TextInputProps) {
  return (
    <TextInput
      multiline
      placeholderTextColor={color.subtle}
      textAlignVertical="top"
      {...props}
      style={[{ minHeight: touch.min * 2, backgroundColor: color.field, borderRadius: radius.md, padding: space.md, fontSize: type.body, color: color.ink }, props.style]}
    />
  );
}
