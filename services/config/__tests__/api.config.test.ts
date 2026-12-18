import { releaseApiUrl, API_CONFIG } from '../api.config';

describe('release API URL', () => {
  it('accepts an https base', () => {
    expect(releaseApiUrl('https://api.rcdelivery.com/api')).toBe('https://api.rcdelivery.com/api');
  });

  it('refuses a missing or plain-http base, so a release build never talks to the API unencrypted', () => {
    expect(() => releaseApiUrl(undefined)).toThrow(/must be an https:\/\/ URL/);
    expect(() => releaseApiUrl('http://api.rcdelivery.com/api')).toThrow(/must be an https:\/\/ URL/);
    expect(() => releaseApiUrl('')).toThrow();
  });
});

describe('dev service URLs', () => {
  it('point each service at its own port, with no payment service', () => {
    // Jest runs as a dev build (__DEV__) without EXPO_PUBLIC_API_URL
    expect(API_CONFIG.BASE_URLS.USER_SERVICE).toMatch(/^http:\/\/[\d.]+:4001\/api$/);
    expect(API_CONFIG.BASE_URLS.DELIVERY_SERVICE).toMatch(/:4003\/api$/);
    expect(API_CONFIG.BASE_URLS).not.toHaveProperty('PAYMENT_SERVICE');
  });
});
