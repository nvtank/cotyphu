/** Rejection sampling keeps all six outcomes equally likely. */
export function fairDie(): number {
  const value = new Uint32Array(1);
  const limit = 0x100000000 - (0x100000000 % 6);
  do {
    globalThis.crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return (value[0] % 6) + 1;
}
export function rollFairDice(): [number, number] {
  return [fairDie(), fairDie()];
}
export const rollDice = rollFairDice;
export interface DiceLogEntry {
  turn: number;
  playerId: number;
  dice: [number, number];
  timestamp: number;
}
export function diceDistribution(log: DiceLogEntry[]): number[] {
  const counts = [0, 0, 0, 0, 0, 0];
  log.forEach((entry) =>
    entry.dice.forEach((face) => {
      counts[face - 1]++;
    }),
  );
  return counts;
}
