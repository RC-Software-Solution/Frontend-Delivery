// app.config.ts: the Sentry config plugin (go-live O1) and each profile's Sentry environment
import appConfig from '../app.config';
import appJson from '../app.json';
import easJson from '../eas.json';

const saved = { ...process.env };
beforeEach(() => {
  for (const k of ['EAS_BUILD_PROFILE', 'SENTRY_AUTH_TOKEN', 'SENTRY_ORG', 'SENTRY_PROJECT']) delete process.env[k];
});
afterEach(() => {
  process.env = { ...saved };
});

const evaluate = () => appConfig({ config: appJson.expo } as any);
const sentry = (c: ReturnType<typeof evaluate>) =>
  (c.plugins ?? []).find((p) => Array.isArray(p) && p[0] === '@sentry/react-native/expo') as [string, Record<string, unknown>];

describe('Sentry config plugin', () => {
  it('is added with source-map upload off when there is no SENTRY_AUTH_TOKEN, so builds still work', () => {
    const [, props] = sentry(evaluate());
    expect(props).toMatchObject({ project: 'rc-delivery', disableAutoUpload: true });
    expect(props.organization).toBeUndefined();
  });

  it('uploads when the token and org are set, and never puts the token in the config', () => {
    process.env.SENTRY_AUTH_TOKEN = 'sntrys_secret';
    process.env.SENTRY_ORG = 'rc-org';
    const c = evaluate();
    expect(sentry(c)[1]).toMatchObject({ organization: 'rc-org', project: 'rc-delivery', disableAutoUpload: false });
    expect(JSON.stringify(c)).not.toContain('sntrys_secret');
  });

  it('refuses a token without an org (the upload would fail the build)', () => {
    process.env.SENTRY_AUTH_TOKEN = 'sntrys_secret';
    expect(() => evaluate()).toThrow(/SENTRY_ORG/);
  });

  it('keeps the plugins from app.json', () => {
    expect(evaluate().plugins).toEqual(expect.arrayContaining(appJson.expo.plugins as any[]));
  });
});

it('gives each build profile its Sentry environment', () => {
  expect(easJson.build.preview.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT).toBe('staging');
  expect(easJson.build.production.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT).toBe('production');
});
