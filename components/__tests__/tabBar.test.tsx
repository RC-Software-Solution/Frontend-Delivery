import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { TabBar } from '../tabBar/tabBar';
import { touch } from '@/theme';

const routes = [
  { key: 'a', name: 'index' },
  { key: 'u', name: 'pendingPayments/index' },
  { key: 's', name: 'settings/index' },
];
const props = (index: number, navigateToTab = jest.fn()) => ({
  state: { index, routes },
  descriptors: Object.fromEntries(routes.map((r) => [r.key, { options: { title: r.name } }])),
  emitter: { emit: jest.fn(() => ({ defaultPrevented: false })) },
  navigateToTab,
}) as any;

it('shows three labelled tabs, each at least 56 dp, with the current one selected', async () => {
  await render(<TabBar {...props(1)} />);
  for (const name of ['Areas', 'Unpaid', 'Settings']) {
    const tab = screen.getByRole('tab', { name });
    expect(StyleSheet.flatten(tab.props.style).minHeight).toBeGreaterThanOrEqual(touch.min);
  }
  expect(screen.getByRole('tab', { name: 'Unpaid' }).props.accessibilityState).toMatchObject({ selected: true });
});

it('pressing another tab navigates to it', async () => {
  const navigateToTab = jest.fn();
  await render(<TabBar {...props(0, navigateToTab)} />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Settings' }));
  expect(navigateToTab).toHaveBeenCalledWith('s');
});

it('the Unpaid tab shows its count as a badge when above 0 (v2 D6)', async () => {
  await render(<TabBar {...props(0)} badges={{ 'pendingPayments/index': 2 }} />);
  expect(screen.getByRole('tab', { name: 'Unpaid, 2' })).toBeTruthy();
  expect(screen.getByTestId('badge-pendingPayments/index')).toBeTruthy();
  await render(<TabBar {...props(0)} badges={{ 'pendingPayments/index': 0 }} />);
  expect(screen.queryByTestId('badge-pendingPayments/index')).toBeNull();
  expect(screen.getByRole('tab', { name: 'Unpaid' })).toBeTruthy();
});
