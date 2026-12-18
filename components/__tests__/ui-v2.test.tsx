import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Avatar, initials } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';
import { ProgressBar } from '../ui/ProgressBar';
import { SlideToConfirm } from '../ui/SlideToConfirm';
import { touch } from '@/theme';

it('initials handle two names, one name and nothing', () => {
  expect(initials('Kasun Perera')).toBe('KP');
  expect(initials('Amal')).toBe('A');
  expect(initials('  ')).toBe('?');
});

it('Avatar shows the initials', async () => {
  await render(<Avatar name="Nimali Silva" />);
  expect(screen.getByText('NS')).toBeTruthy();
});

it('ProgressBar reports done of total and never exceeds 100%', async () => {
  await render(<ProgressBar done={5} total={13} />);
  expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({ min: 0, max: 13, now: 5 });
  await render(<ProgressBar done={3} total={0} />);
  expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(3);
});

it('IconButton is a labelled 56 dp button', async () => {
  const onPress = jest.fn();
  await render(<IconButton icon="call-outline" label="Call Kasun" onPress={onPress} />);
  const b = screen.getByRole('button', { name: 'Call Kasun' });
  expect(StyleSheet.flatten(b.props.style).minHeight).toBe(touch.min);
  expect(StyleSheet.flatten(b.props.style).minWidth).toBe(touch.min);
  await fireEvent.press(b);
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('SlideToConfirm can be activated without sliding, once', async () => {
  const onConfirm = jest.fn();
  // The app root provides GestureHandlerRootView (app/_layout.tsx)
  await render(<GestureHandlerRootView><SlideToConfirm label="Slide: delivered, paid" onConfirm={onConfirm} /></GestureHandlerRootView>);
  const track = screen.getByLabelText('Slide: delivered, paid');
  await fireEvent(track, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

// v2 V8

it('Chip keeps its status pair and gains a dot in the same colour', async () => {
  const { Chip } = require('../ui/Chip');
  const { status } = require('@/theme');
  await render(<Chip label="Waiting" tone="waiting" />);
  expect(StyleSheet.flatten(screen.getByText('Waiting').props.style).color).toBe(status.waiting.fg);
  expect(StyleSheet.flatten(screen.getByTestId('chip-dot').props.style).backgroundColor).toBe(status.waiting.fg);
});

it('Skeleton renders without any provider', async () => {
  const { Skeleton } = require('../ui/Skeleton');
  await render(<Skeleton height={40} />);
  expect(screen.getByTestId('skeleton')).toBeTruthy();
});

it('SuccessCheck reports done', async () => {
  const { SuccessCheck } = require('../ui/SuccessCheck');
  const onDone = jest.fn();
  await render(<SuccessCheck onDone={onDone} />);
  expect(screen.getByTestId('success-check')).toBeTruthy();
  await waitFor(() => expect(onDone).toHaveBeenCalled());
});
