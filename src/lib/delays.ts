export const simulateDelay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const randomDelay = (min: number, max: number): Promise<void> =>
  simulateDelay(min + Math.random() * (max - min));
