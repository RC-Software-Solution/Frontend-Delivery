import AsyncStorage from '@react-native-async-storage/async-storage';

// Keys older builds kept: the single chosen area (rc_selected_area) and local counters. The app no longer
// stores a selection (Areas shows every area held), so sign-in and log out only clear these.
const KEY = 'rc_selected_area';
const LEGACY_PREFIXES = ['rc_delivery_paid_summary_area_', 'rc_delivery_unpaid_collected_area_'];

/** Forget the selection and the local counters older builds kept */
export async function clearDeliveryStorage(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const stale = keys.filter((k) => k === KEY || LEGACY_PREFIXES.some((p) => k.startsWith(p)));
  if (stale.length) await AsyncStorage.multiRemove(stale);
}
