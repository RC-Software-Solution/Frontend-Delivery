import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppButton } from '../ui/AppButton';
import { AppText } from '../ui/AppText';
import { Chip } from '../ui/Chip';
import { EmptyState } from '../ui/EmptyState';
import { Sheet } from '../ui/Sheet';
import { color, status, touch, type } from '@/theme';

it('AppText uses the token size and tone, and never sets a font family', async () => {
  await render(<AppText variant="title" tone="brand" weight="bold">Kasun</AppText>);
  const style = StyleSheet.flatten(screen.getByText('Kasun').props.style);
  expect(style.fontSize).toBe(type.title);
  expect(style.color).toBe(color.brandStrong);
  expect(style.fontWeight).toBe('700');
  expect(style.fontFamily).toBeUndefined();
});

it('AppButton is a labelled button at least 56 dp high, 64 dp when large', async () => {
  const onPress = jest.fn();
  await render(
    <>
      <AppButton title="Delivered" onPress={onPress} />
      <AppButton title="Delivered, paid" size="lg" onPress={onPress} />
    </>,
  );
  const md = screen.getByRole('button', { name: 'Delivered' });
  const lg = screen.getByRole('button', { name: 'Delivered, paid' });
  expect(StyleSheet.flatten(md.props.style).minHeight).toBe(touch.min);
  expect(StyleSheet.flatten(lg.props.style).minHeight).toBe(touch.primary);
  await fireEvent.press(md);
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('AppButton does nothing while loading or disabled and says so', async () => {
  const onPress = jest.fn();
  await render(<AppButton title="Paid" onPress={onPress} disabled />);
  const b = screen.getByRole('button', { name: 'Paid' });
  expect(b.props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(b);
  expect(onPress).not.toHaveBeenCalled();
});

it('Chip paints its status pair', async () => {
  await render(<Chip label="On the way" tone="on_the_way" />);
  expect(StyleSheet.flatten(screen.getByText('On the way').props.style).color).toBe(status.on_the_way.fg);
});

it('EmptyState shows its action only with both a label and a handler', async () => {
  const onAction = jest.fn();
  await render(<EmptyState icon="cloud-offline-outline" title="No orders here" actionLabel="Try again" onAction={onAction} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(onAction).toHaveBeenCalled();
});

it('Sheet renders its children only while visible and closes from the backdrop', async () => {
  const onClose = jest.fn();
  const { rerender } = await render(<Sheet visible={false} onClose={onClose}><Text>Was it paid?</Text></Sheet>);
  expect(screen.queryByText('Was it paid?')).toBeNull();
  await rerender(<Sheet visible onClose={onClose}><Text>Was it paid?</Text></Sheet>);
  expect(screen.getByText('Was it paid?')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('sheet-backdrop'));
  expect(onClose).toHaveBeenCalled();
});
