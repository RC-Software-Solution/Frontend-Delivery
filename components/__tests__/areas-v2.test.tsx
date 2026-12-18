import { render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import AreasScreen from '@/screens/areas/areas.screen';
import { type } from '@/theme';

jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return { router: { push: jest.fn() }, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('@/services/delivery/areaOverview', () => ({ loadOverview: jest.fn() }));
jest.mock('@/hooks/useActionQueue', () => ({ useActionQueue: () => [] }));
let mockLanguage = 'en';
jest.mock('@/services/settings/SettingsContext', () => ({
  ...jest.requireActual('@/services/settings/SettingsContext'),
  useSettings: () => ({ settings: { language: mockLanguage, handover: 'two_step' }, update: jest.fn(), ready: true }),
}));

import { loadOverview } from '@/services/delivery/areaOverview';
const overview = loadOverview as jest.Mock;

const SUM = (left: number, delivered: number) => ({
  to_deliver: { orders: left, parcels: left + 1 }, delivered: { orders: delivered, parcels: delivered }, failed: { orders: 0 },
  collected: { orders: delivered, amount: 450 * delivered }, unpaid: { orders: 0, amount: 0, list: [] },
});
const lunch = { id: 2, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [1, 2, 3], taken: [], start_time: '', end_time: '', notes: null };
const rows = (sums: ReturnType<typeof SUM>[]) => sums.map((summary, i) => ({ areaId: i + 1, name: ['Kaduwela', 'Kelaniya', 'Kiribathgoda'][i], summary }));

beforeEach(() => {
  jest.clearAllMocks();
  mockLanguage = 'en';
});

it('the first area with orders left is the one hero; finished areas show a check line', async () => {
  overview.mockResolvedValue({ sessions: [lunch], session: lunch, rows: rows([SUM(0, 6), SUM(8, 5), SUM(3, 0)]) });
  await render(<AreasScreen />);
  const hero = await screen.findByTestId('area-hero');
  expect(screen.getAllByTestId('area-hero')).toHaveLength(1);
  expect(within(hero).getByText('Kelaniya')).toBeTruthy();
  expect(within(screen.getByTestId('area-row-Kaduwela')).getByText('All delivered')).toBeTruthy();
  expect(StyleSheet.flatten(screen.getByTestId('area-hero-orders').props.style).fontSize).toBe(type.count);
});

it('no hero once every area is finished', async () => {
  overview.mockResolvedValue({ sessions: [lunch], session: lunch, rows: rows([SUM(0, 6), SUM(0, 5)]) });
  await render(<AreasScreen />);
  expect(await screen.findByTestId('area-row-Kelaniya')).toBeTruthy();
  expect(screen.queryByTestId('area-hero')).toBeNull();
});

it('Sinhala counts are 2 sp larger (v2 A6)', async () => {
  mockLanguage = 'si';
  overview.mockResolvedValue({ sessions: [lunch], session: lunch, rows: rows([SUM(8, 5)]) });
  await render(<AreasScreen />);
  expect(StyleSheet.flatten((await screen.findByTestId('area-hero-orders')).props.style).fontSize).toBe(type.count + 2);
});
