import { decideGate, fetchAppVersion } from '../versionGate';

const info = (min: string, latest: string, update_url = 'https://play.google.com/store/apps/details?id=com.company.rc.delivery') =>
  ({ app: 'delivery', platform: 'android', min_version: min, latest_version: latest, update_url });

describe('decideGate', () => {
  it('blocks below min_version', () => {
    expect(decideGate('1.0.0', info('1.1.0', '1.2.0'))).toEqual({ kind: 'required', updateUrl: info('', '').update_url });
  });

  it('suggests an update below latest_version only', () => {
    expect(decideGate('1.1.0', info('1.1.0', '1.2.0'))).toEqual({ kind: 'available', latest: '1.2.0', updateUrl: info('', '').update_url });
  });

  it('is quiet when up to date or ahead of the server', () => {
    expect(decideGate('1.2.0', info('1.1.0', '1.2.0'))).toEqual({ kind: 'ok' });
    expect(decideGate('1.3.0', info('1.1.0', '1.2.0'))).toEqual({ kind: 'ok' });
  });

  it('a min of 0.0.0 never blocks', () => {
    expect(decideGate('0.0.1', info('0.0.0', '0.0.0'))).toEqual({ kind: 'ok' });
    expect(decideGate('1.0.0', info('0.0.0', '0.0.0'))).toEqual({ kind: 'ok' });
  });

  it('fails open on no answer, an unknown installed version, or versions it cannot read', () => {
    expect(decideGate('1.0.0', null)).toEqual({ kind: 'ok' });
    expect(decideGate(null, info('9.0.0', '9.0.0'))).toEqual({ kind: 'ok' });
    expect(decideGate('1.0.0', { min_version: 'soon', latest_version: '' })).toEqual({ kind: 'ok' });
    expect(decideGate('1.0.0', {})).toEqual({ kind: 'ok' });
  });

  it('opens store links only', () => {
    expect(decideGate('1.0.0', info('2.0.0', '2.0.0', ''))).toEqual({ kind: 'required', updateUrl: null });
    expect(decideGate('1.0.0', info('2.0.0', '2.0.0', 'javascript:alert(1)'))).toEqual({ kind: 'required', updateUrl: null });
    expect(decideGate('1.0.0', info('2.0.0', '2.0.0', 'http://example.com'))).toEqual({ kind: 'required', updateUrl: null });
    expect(decideGate('1.0.0', info('2.0.0', '2.0.0', 'itms-apps://apps.apple.com/app/id1'))).toEqual({ kind: 'required', updateUrl: 'itms-apps://apps.apple.com/app/id1' });
  });
});

describe('fetchAppVersion', () => {
  const ok = (body: unknown) => jest.fn(async () => ({ ok: true, json: async () => body }) as unknown as Response);

  it('asks the public route for this app and platform', async () => {
    const fetchImpl = ok(info('1.0.0', '1.1.0'));
    expect(await fetchAppVersion('https://api.rcdelivery.com/api', 'ios', { fetchImpl })).toEqual(info('1.0.0', '1.1.0'));
    expect(fetchImpl).toHaveBeenCalledWith('https://api.rcdelivery.com/api/users/app-version?app=delivery&platform=ios', expect.anything());
    // public: no Authorization header
    expect((fetchImpl.mock.calls[0] as unknown[])[1]).toEqual(expect.objectContaining({ headers: { Accept: 'application/json' } }));
  });

  it('answers null on a failed request, a non-2xx answer or a body that is not JSON', async () => {
    expect(await fetchAppVersion('x', 'ios', { fetchImpl: jest.fn(async () => { throw new TypeError('Network request failed'); }) })).toBeNull();
    expect(await fetchAppVersion('x', 'ios', { fetchImpl: jest.fn(async () => ({ ok: false, status: 404 }) as Response) })).toBeNull();
    expect(await fetchAppVersion('x', 'ios', { fetchImpl: jest.fn(async () => ({ ok: true, json: async () => { throw new SyntaxError('bad'); } }) as unknown as Response) })).toBeNull();
    expect(await fetchAppVersion('x', 'ios', { fetchImpl: ok('1.0.0') })).toBeNull();
  });

  it('answers null when the server takes too long, even if fetch ignores the abort', async () => {
    jest.useFakeTimers();
    try {
      const pending = fetchAppVersion('x', 'android', { timeoutMs: 5000, fetchImpl: jest.fn(() => new Promise<Response>(() => undefined)) });
      jest.advanceTimersByTime(5000);
      expect(await pending).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});
