import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { TokenUtils } from '../token.utils';

const secure = (SecureStore as unknown as { __store: Map<string, string> }).__store;

beforeEach(async () => {
  secure.clear();
  await AsyncStorage.clear();
});

describe('token storage', () => {
  it('saves tokens in encrypted storage, never in AsyncStorage', async () => {
    await TokenUtils.saveTokens('access-1', 'refresh-1');
    expect(secure.get('access_token')).toBe('access-1');
    expect(secure.get('refresh_token')).toBe('refresh-1');
    expect(await AsyncStorage.getItem('access_token')).toBeNull();
    expect(await AsyncStorage.getItem('refresh_token')).toBeNull();
    expect(await TokenUtils.getAccessToken()).toBe('access-1');
  });

  it('moves a token left in AsyncStorage by an older build, so drivers stay logged in after the update', async () => {
    await AsyncStorage.setItem('access_token', 'old-access');
    await AsyncStorage.setItem('refresh_token', 'old-refresh');

    expect(await TokenUtils.getAccessToken()).toBe('old-access');
    expect(await TokenUtils.getRefreshToken()).toBe('old-refresh');

    expect(secure.get('access_token')).toBe('old-access');
    expect(await AsyncStorage.getItem('access_token')).toBeNull();
    expect(await AsyncStorage.getItem('refresh_token')).toBeNull();
  });

  it('clearing removes tokens from both stores', async () => {
    await TokenUtils.saveTokens('a', 'r');
    await AsyncStorage.setItem('refresh_token', 'stray-old-copy');
    await TokenUtils.clearTokens();
    expect(await TokenUtils.getAccessToken()).toBeNull();
    expect(await TokenUtils.getRefreshToken()).toBeNull();
    expect(await AsyncStorage.getItem('refresh_token')).toBeNull();
  });

  it('a storage error reads as logged out instead of crashing', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockRejectedValueOnce(new Error('keychain locked'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(await TokenUtils.getAccessToken()).toBeNull();
  });
});
