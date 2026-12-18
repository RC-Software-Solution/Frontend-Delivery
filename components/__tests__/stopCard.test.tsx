import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StopCard, StopCardProps } from '../stops/StopCard';
import { isHostelStop } from '../stops/stopCardState';

const order = (over: object = {}) => ({
  order_id: 'ORD-1-abcd', status: 'delivering', payment_status: 'pending', customer_id: 'c', customer_name: 'Kasun Perera',
  customer_phone: '0771234567', customer_address: 'No. 5, Lake Rd', area_id: 3, meal_time: 'lunch', target_date: '2026-10-29',
  total_price: 450, failure_reason: null, created_at: '', items: [{ food_name: 'Rice', quantity: 2, price: 225, meal_type: 'veg' }], queueIds: [], ...over,
}) as any;

const props = (over: Partial<StopCardProps> = {}): StopCardProps => ({
  order: order(), expanded: false, onToggle: jest.fn(), showPhoneDigits: false, hostel: false, handover: 'two_step',
  onDelivered: jest.fn(), onDeliveredPaid: jest.fn(), onDeliveredNotPaid: jest.fn(), onFailed: jest.fn(), onMore: jest.fn(), onDismiss: jest.fn(),
  ...over,
});

function Toggling(p: StopCardProps) {
  const [expanded, setExpanded] = React.useState(false);
  return <StopCard {...p} expanded={expanded} onToggle={() => setExpanded((e) => !e)} />;
}

it('a collapsed on-the-way card shows the Delivered icon button and no Failed', async () => {
  await render(<StopCard {...props()} />);
  expect(screen.getByRole('button', { name: 'Delivered' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Failed' })).toBeNull();
  expect(screen.getByText('#ABCD')).toBeTruthy();
});

it('pressing the card shows the address, Failed and More', async () => {
  await render(<Toggling {...props()} />);
  await fireEvent.press(screen.getByTestId('toggle-ORD-1-abcd'));
  expect(screen.getByText('No. 5, Lake Rd')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Failed' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'More' })).toBeTruthy();
});

it('Call shows for a lone address with a phone, and not at a hostel', async () => {
  await render(<StopCard {...props({ expanded: true })} />);
  expect(screen.getByRole('button', { name: 'Call Kasun Perera' })).toBeTruthy();
  await render(<StopCard {...props({ expanded: true, hostel: true })} />);
  expect(screen.queryByRole('button', { name: 'Call Kasun Perera' })).toBeNull();
  expect(isHostelStop(order(), [order(), order({ order_id: 'x', customer_address: ' no. 5,  LAKE rd' })])).toBe(true);
  expect(isHostelStop(order(), [order(), order({ order_id: 'x', customer_address: 'Elsewhere' })])).toBe(false);
  expect(isHostelStop(order(), [order(), order({ order_id: 'x', status: 'cancelled' })])).toBe(false);
});

it('pressing Delivered calls onDelivered once and does not toggle the card', async () => {
  const p = props();
  await render(<StopCard {...p} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Delivered' }));
  expect(p.onDelivered).toHaveBeenCalledTimes(1);
  expect(p.onToggle).not.toHaveBeenCalled();
});

it('a delivered card shows no hand-over buttons, only More for a payment correction', async () => {
  await render(<StopCard {...props({ order: order({ status: 'completed', payment_status: 'paid' }), expanded: true })} />);
  expect(screen.queryByRole('button', { name: 'Delivered' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Failed' })).toBeNull();
  expect(within(screen.getByTestId('stop-ORD-1-abcd')).getByRole('button', { name: 'More' })).toBeTruthy();
});

it('the same name twice shows the phone ending on the collapsed card', async () => {
  await render(<StopCard {...props({ showPhoneDigits: true })} />);
  expect(screen.getByText('Phone …4567')).toBeTruthy();
});
