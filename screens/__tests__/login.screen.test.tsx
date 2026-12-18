import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';
import LoginScreen from '../auth/login/login.screen';
import { SettingsProvider } from '@/services/settings/SettingsContext';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/services/push/push.service', () => ({ getFcmToken: jest.fn(async () => 'fcm-1') }));
jest.mock('@/services/delivery/selection', () => ({ clearDeliveryStorage: jest.fn(async () => undefined) }));
jest.mock('@/services', () => ({
  authService: { login: jest.fn() },
  ErrorUtils: { getErrorMessage: (e: any) => e?.message ?? 'error' },
}));
import { router } from 'expo-router';
import { authService } from '@/services';
const login = authService.login as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

it('both fields are required', async () => {
  await render(<LoginScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByText('Email is required')).toBeTruthy();
  expect(screen.getByText('Password is required')).toBeTruthy();
  expect(login).not.toHaveBeenCalled();
});

it('a good login goes straight to the areas, with no success popup', async () => {
  login.mockResolvedValue({ user: { full_name: 'Flow Delivery' } });
  await render(<LoginScreen />);
  await fireEvent.changeText(screen.getByLabelText('Email'), ' flow.delivery@test.local ');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'Passw0rd!');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/(tabs)'));
  expect(login).toHaveBeenCalledWith({ email: 'flow.delivery@test.local', password: 'Passw0rd!', fcm_token: 'fcm-1' });
  expect(Alert.alert).not.toHaveBeenCalled();
});

it('wrong password and non-driver accounts get their messages in a banner', async () => {
  login.mockRejectedValueOnce(new Error('Invalid credentials'));
  await render(<LoginScreen />);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'a@b.c');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'x');
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Invalid email or password. Please try again')).toBeTruthy();
  login.mockRejectedValueOnce(new Error('Only delivery personnel can log in'));
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Only delivery personnel are allowed to access this application')).toBeTruthy();
});

it('the language can be switched before signing in', async () => {
  await render(<SettingsProvider><LoginScreen /></SettingsProvider>);
  await fireEvent.press(await screen.findByRole('button', { name: 'සිංහල' }));
  expect(await screen.findByRole('button', { name: 'පිවිසෙන්න' })).toBeTruthy();
});

it('no Remember me', async () => {
  await render(<LoginScreen />);
  expect(screen.queryByText(/Remember me/i)).toBeNull();
});

it('a required-field message goes away once the driver types', async () => {
  await render(<LoginScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await fireEvent.changeText(screen.getByLabelText('Email'), 'a');
  expect(screen.queryByText('Email is required')).toBeNull();
  expect(screen.getByText('Password is required')).toBeTruthy();
});
