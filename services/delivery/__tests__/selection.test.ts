import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearDeliveryStorage } from '../selection';

beforeEach(() => AsyncStorage.clear());

it('clears the selection and the legacy local counters only', async () => {
  await AsyncStorage.setItem('rc_selected_area', '{"areaId":3}');
  await AsyncStorage.multiSet([['rc_delivery_paid_summary_area_3', '{}'], ['rc_delivery_unpaid_collected_area_3', '{}'], ['access_token', 't']]);
  await clearDeliveryStorage();
  expect(await AsyncStorage.getAllKeys()).toEqual(['access_token']);
});
