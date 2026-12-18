import * as Haptics from 'expo-haptics';

// Feedback only: a missing or failing haptics engine must never stop the action it accompanies.
const safely = (run: () => unknown) => {
  try {
    Promise.resolve(run()).catch(() => undefined);
  } catch {
    // no haptics on this device
  }
};

/** A light tap: a control reached its end (slide to confirm). */
export const hapticTap = () => safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));

/** An action was saved on the phone (spec §6.5 feedback). */
export const hapticSuccess = () => safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
