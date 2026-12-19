import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Sentry from '@sentry/react-native';
import { ErrorBoundary } from '@/app/_layout';
import { initSentry } from '@/services/monitoring/sentry';

// The root error screen (go-live O1): a way out of a render error, reported to Sentry when it is on
describe('root ErrorBoundary', () => {
  it('shows the error screen without any provider, and Try again retries', async () => {
    const retry = jest.fn(async () => {});
    await render(<ErrorBoundary error={new Error('boom')} retry={retry} />);
    expect(screen.getByText('Something went wrong. Please try again.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Try again'));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('reports the error to Sentry when it is on', async () => {
    initSentry({ dsn: 'https://k@o1.ingest.sentry.io/2' }); // Sentry itself is a Jest stand-in (jest.setup.ts)
    const error = new Error('render failed');
    await render(<ErrorBoundary error={error} retry={jest.fn(async () => {})} />);
    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });
});
