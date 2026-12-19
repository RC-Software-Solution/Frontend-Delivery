import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import SettingsScreen from '../settings/settings.screen';
import { SettingsProvider } from '@/services/settings/SettingsContext';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/services', () => ({
  authService: { getCurrentUser: jest.fn(async () => ({ full_name: 'Flow Delivery' })), logout: jest.fn(async () => undefined) },
}));
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'opened' })) }));
let mockQueue: any[] = [];
jest.mock('@/hooks/useActionQueue', () => ({ useActionQueue: () => mockQueue }));
import { router } from 'expo-router';
import { authService } from '@/services';
import * as WebBrowser from 'expo-web-browser';

const renderIt = () => render(<SettingsProvider><SettingsScreen /></SettingsProvider>);

beforeEach(async () => {
  jest.clearAllMocks();
  mockQueue = [];
  await AsyncStorage.clear();
});

it('switches the language at once and keeps it', async () => {
  await renderIt();
  await fireEvent.press(await screen.findByRole('radio', { name: 'සිංහල' }));
  expect(await screen.findByText('සැකසුම්')).toBeTruthy();
  await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem('rc_settings'))!).language).toBe('si'));
});

it('two steps is the default; one tap can be chosen', async () => {
  await renderIt();
  expect((await screen.findByRole('radio', { name: /Two steps/ })).props.accessibilityState).toMatchObject({ checked: true });
  await fireEvent.press(screen.getByRole('radio', { name: /One tap, with Undo/ }));
  await waitFor(async () => expect(JSON.parse((await AsyncStorage.getItem('rc_settings'))!).handover).toBe('one_tap'));
  expect(screen.getByText('Tap Delivered, paid or Delivered, not paid. Undo for 5 seconds.')).toBeTruthy();
});

it('shows who is signed in and logs out', async () => {
  await renderIt();
  expect(await screen.findByText('Signed in as Flow Delivery')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
  await waitFor(() => expect(authService.logout).toHaveBeenCalled());
  expect(router.replace).toHaveBeenCalledWith('/(routes)/login');
});

it('log out is blocked while updates wait to be sent; refused ones do not block', async () => {
  mockQueue = [{ state: 'waiting' }, { state: 'waiting' }, { state: 'refused' }];
  await renderIt();
  await fireEvent.press(await screen.findByRole('button', { name: 'Log out' }));
  expect(screen.getByText('2 updates are not sent yet. Connect to the internet to send them before logging out.')).toBeTruthy();
  expect(authService.logout).not.toHaveBeenCalled();
});

describe('privacy and terms links', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('open the legal pages on the API host', async () => {
    delete process.env.EXPO_PUBLIC_WEB_URL;
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/api';
    await renderIt();
    await fireEvent.press(await screen.findByRole('link', { name: 'Privacy policy' }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenLastCalledWith('https://api.example.com/privacy');
    await fireEvent.press(screen.getByRole('link', { name: 'Terms of service' }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenLastCalledWith('https://api.example.com/terms');
    await fireEvent.press(screen.getByRole('link', { name: 'Delete my account' }));
    expect(WebBrowser.openBrowserAsync).toHaveBeenLastCalledWith('https://api.example.com/delete-account');
  });

  it('are hidden in a dev build on local services', async () => {
    delete process.env.EXPO_PUBLIC_WEB_URL;
    delete process.env.EXPO_PUBLIC_API_URL;
    await renderIt();
    await screen.findByText('Signed in as Flow Delivery');
    expect(screen.queryByText('Privacy and terms')).toBeNull();
  });
});
