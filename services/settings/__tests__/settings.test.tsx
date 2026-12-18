import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Pressable, Text } from 'react-native';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../settings';
import { SettingsProvider, useSettings, useT } from '../SettingsContext';

beforeEach(() => AsyncStorage.clear());

it('defaults to English and two steps, and ignores a broken stored value', async () => {
  expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  await AsyncStorage.setItem('rc_settings', '{"language":"fr","handover":"x"}');
  expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  await AsyncStorage.setItem('rc_settings', 'not json');
  expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
});

it('round-trips the settings', async () => {
  await saveSettings({ language: 'si', handover: 'one_tap' });
  expect(await loadSettings()).toEqual({ language: 'si', handover: 'one_tap' });
});

function Probe() {
  const t = useT();
  const { settings, update } = useSettings();
  return (
    <>
      <Text>{t('tabs.areas')}</Text>
      <Text>{settings.handover}</Text>
      <Pressable accessibilityRole="button" onPress={() => update({ language: 'si' })}><Text>switch</Text></Pressable>
    </>
  );
}

it('without a provider the app reads English defaults', async () => {
  await render(<Probe />);
  expect(screen.getByText('Areas')).toBeTruthy();
  expect(screen.getByText('two_step')).toBeTruthy();
});

it('the provider loads the stored language and switches at once, persisting it', async () => {
  await saveSettings({ language: 'en', handover: 'one_tap' });
  await render(<SettingsProvider><Probe /></SettingsProvider>);
  expect(await screen.findByText('one_tap')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'switch' }));
  expect(await screen.findByText('ප්‍රදේශ')).toBeTruthy();
  await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem('rc_settings'))!).language).toBe('si'));
});
