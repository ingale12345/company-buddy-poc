/** Starts a stopwatch. Call the result to read it: "420 ms" or "1.4 s". */
export function startTimer(): () => string {
  const start = performance.now();
  return () => {
    const ms = performance.now() - start;
    return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
  };
}

/** "1 passage", "7 passages", "1,536 numbers". */
export const count = (n: number, noun: string) =>
  `${n.toLocaleString('en-IN')} ${noun}${n === 1 ? '' : 's'}`;
