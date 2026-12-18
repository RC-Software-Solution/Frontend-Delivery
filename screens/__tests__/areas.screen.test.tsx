import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import AreasScreen from '../areas/areas.screen';

jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return { router: { push: jest.fn() }, useFocusEffect: (cb: () => void) => useEffect(cb, [cb]) };
});
jest.mock('@/services/delivery/areaOverview', () => ({ ...jest.requireActual('@/services/delivery/areaOverview'), loadOverview: jest.fn() }));
let mockQueue: any[] = [];
jest.mock('@/hooks/useActionQueue', () => ({ useActionQueue: () => mockQueue }));

import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { loadOverview } from '@/services/delivery/areaOverview';
const overview = loadOverview as jest.Mock;

const SUM = (toDeliver: number, parcels: number) => ({
  to_deliver: { orders: toDeliver, parcels }, delivered: { orders: 5, parcels: 6 }, failed: { orders: 0 },
  collected: { orders: 4, amount: 2250 }, unpaid: { orders: 1, amount: 450, list: [] },
});
const lunch = { id: 2, date: '2026-10-29', meal_time: 'lunch', state: 'closed', mine: [3, 4], taken: [], start_time: '', end_time: '', notes: null };
const dinner = { ...lunch, id: 3, meal_time: 'dinner', state: 'open', mine: [3] };

beforeEach(() => {
  jest.clearAllMocks();
  mockQueue = [];
  overview.mockResolvedValue({
    sessions: [lunch, dinner], session: lunch,
    rows: [{ areaId: 3, name: 'Hostel A', summary: SUM(8, 12) }, { areaId: 4, name: 'Kandy Rd', summary: SUM(0, 0) }],
  });
});

it('one large row per area with what is left to deliver, and the session state', async () => {
  await render(<AreasScreen />);
  expect(await screen.findByText('Hostel A')).toBeTruthy();
  expect(screen.getByText('8 orders')).toBeTruthy(); // v2 D1: the hero splits the line
  expect(screen.getByText('12 parcels to deliver')).toBeTruthy();
  expect(screen.getAllByText('5 delivered · Rs 2,250.00 collected')).toHaveLength(2); // both rows share the fixture
  expect(screen.getByText('All delivered')).toBeTruthy();
  expect(screen.getByText('Lunch · Delivery time')).toBeTruthy();
  expect(useKeepAwake).toHaveBeenCalled();
});

it('switching meal reloads that session', async () => {
  await render(<AreasScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Dinner' }));
  expect(overview).toHaveBeenLastCalledWith(3);
});

it('an area opens its stops with the session in the params', async () => {
  await render(<AreasScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: /Hostel A/ }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/(routes)/stops', params: { areaId: '3', area: 'Hostel A', sessionId: '2', mealTime: 'lunch', date: '2026-10-29' } });
});

it('shows how many updates are waiting to send', async () => {
  mockQueue = [{ state: 'waiting' }, { state: 'waiting' }, { state: 'refused' }];
  await render(<AreasScreen />);
  expect(await screen.findByText('2 updates waiting to send')).toBeTruthy();
});

it('not assigned today', async () => {
  overview.mockResolvedValue({ sessions: [], session: null, rows: [] });
  await render(<AreasScreen />);
  expect(await screen.findByText('You are not assigned to a meal session today. Please contact an administrator.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Refresh' })).toBeTruthy();
});

it('no areas in this meal offers Manage areas', async () => {
  overview.mockResolvedValue({ sessions: [lunch], session: { ...lunch, mine: [] }, rows: [] });
  await render(<AreasScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Manage areas' }));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/(routes)/manage-areas', params: { sessionId: '2' } });
});

it('offline first load shows the error with Try again, which reloads', async () => {
  overview.mockRejectedValueOnce({ status: 0, code: 'NETWORK_ERROR', message: 'Network error' });
  await render(<AreasScreen />);
  expect(await screen.findByText("Couldn't load your areas")).toBeTruthy();
  expect(screen.getByText('Check your connection and try again.')).toBeTruthy();
  await act(async () => { await fireEvent.press(screen.getByRole('button', { name: 'Try again' })); });
  expect(await screen.findByText('Hostel A')).toBeTruthy();
});

it('one failing area shows its own message and keeps the rest', async () => {
  overview.mockResolvedValue({ sessions: [lunch], session: lunch, rows: [{ areaId: 3, name: 'Hostel A', summary: SUM(8, 12) }, { areaId: 4, name: 'Kandy Rd', summary: null, error: 'x' }] });
  await render(<AreasScreen />);
  expect(await screen.findByText("Couldn't load this area's counts")).toBeTruthy();
  expect(screen.getByText('8 orders')).toBeTruthy();
});
