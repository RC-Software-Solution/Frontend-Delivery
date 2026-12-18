export const shouldConfirm = (translationX: number, trackWidth: number, thumb: number) =>
  translationX >= (trackWidth - thumb) * 0.9;
