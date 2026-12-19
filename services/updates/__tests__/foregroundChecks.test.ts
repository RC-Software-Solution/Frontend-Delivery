import { AppState } from 'react-native';
import { onLaunchAndForeground } from '../foregroundChecks';

let listeners: ((s: string) => void)[] = [];
const remove = jest.fn();
beforeEach(() => {
  listeners = [];
  remove.mockClear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_t, l: any) => { listeners.push(l); return { remove } as any; });
});
const foreground = async (state = 'active') => { listeners.forEach((l) => l(state)); await new Promise((r) => setTimeout(r, 0)); };

it('runs on launch, then on return to the foreground at most once per interval', async () => {
  let now = 0;
  const check = jest.fn(async () => true);
  const stop = onLaunchAndForeground(check, 1000, () => now, 0);
  await new Promise((r) => setTimeout(r, 0));
  expect(check).toHaveBeenCalledTimes(1);

  now = 500;
  await foreground();
  expect(check).toHaveBeenCalledTimes(1);
  await foreground('background');
  now = 1000;
  await foreground('background');
  expect(check).toHaveBeenCalledTimes(1);
  await foreground();
  expect(check).toHaveBeenCalledTimes(2);

  stop();
  expect(remove).toHaveBeenCalled();
});

it('a check that could not finish runs again on a return at least a minute later', async () => {
  let now = 0;
  const check = jest.fn(async () => false);
  onLaunchAndForeground(check, 3_600_000, () => now);
  await new Promise((r) => setTimeout(r, 0));
  now = 1000;
  await foreground(); // too soon: no second request
  expect(check).toHaveBeenCalledTimes(1);
  now = 61_000;
  await foreground();
  expect(check).toHaveBeenCalledTimes(2);
});

it('never runs two at once, and survives a check that throws', async () => {
  let release!: () => void;
  const check = jest.fn(() => new Promise<boolean>((r) => { release = () => r(true); }));
  onLaunchAndForeground(check, 0, () => 0, 0);
  await foreground();
  expect(check).toHaveBeenCalledTimes(1);
  release();
  await new Promise((r) => setTimeout(r, 0));

  const throwing = jest.fn(async () => { throw new Error('boom'); });
  onLaunchAndForeground(throwing, 1000, () => 0, 0);
  await new Promise((r) => setTimeout(r, 0));
  await foreground();
  expect(throwing).toHaveBeenCalledTimes(2);
});
