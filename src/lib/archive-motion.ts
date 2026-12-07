export const archiveMotion = {
  duration: { fast: 150, base: 220, slow: 400 },
  exitDuration: { fast: 105, base: 160, slow: 280 },
  reducedDuration: 1,
  enterEase: [0.16, 1, 0.3, 1] as [number, number, number, number],
  exitEase: [0.4, 0, 1, 1] as [number, number, number, number],
};

export function archiveTransition(speed: keyof typeof archiveMotion.duration, reduced: boolean | null, exit = false) {
  const duration = exit ? archiveMotion.exitDuration[speed] : archiveMotion.duration[speed];
  return {
    duration: (reduced ? archiveMotion.reducedDuration : duration) / 1000,
    ease: exit ? archiveMotion.exitEase : archiveMotion.enterEase,
  };
}
