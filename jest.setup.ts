// Native modules don't exist under Jest: replace them with the libraries' own fakes.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => void store.set(k, v)),
    deleteItemAsync: jest.fn(async (k: string) => void store.delete(k)),
    __store: store, // tests read/reset this directly
  };
});

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// RN 0.88 serves `AssetRegistry` from a private module that jest-expo's stub does not cover.
jest.mock('react-native/src/private/assets/AssetRegistry', () => ({ AssetRegistry: jest.requireMock('react-native/asset-registry') }));

require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Sentry's SDK is native, and its ESM build doesn't load under Jest: a stand-in that records calls
// (services/monitoring/__tests__/sentry.test.ts checks them).
jest.mock('@sentry/react-native', () => ({ init: jest.fn(), captureException: jest.fn() }));
