/** True when the thumb has travelled at least 90% of the track. Runs on the UI thread inside the pan gesture. */
export function shouldConfirm(translationX: number, trackWidth: number, thumb: number): boolean {
  'worklet';
  return translationX >= (trackWidth - thumb) * 0.9;
}
