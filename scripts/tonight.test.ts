import { BOARD_LIBRARY, boardSeats } from '../src/game/boards';
import { DEFAULT_RULES } from '../src/game/config';
import { createGame } from '../src/game/engine';
import { tonightTally } from '../src/game/tonight';
import type { Game } from '../src/game/types';

const board = BOARD_LIBRARY[0];

function fixture(startedAt: number, endedAt?: number, winner?: 'good' | 'wolf' | 'draw'): Game {
  return {
    ...createGame('今晚战绩', board.name, boardSeats(board).map((role, index) => ({ name: `P${index + 1}`, role })), DEFAULT_RULES),
    startedAt,
    ...(endedAt !== undefined ? { endedAt } : {}),
    ...(winner ? { stage: 'ended', winner } : {}),
  } as Game;
}

describe('tonight tally', () => {
  const now = 1_800_000_000_000;
  const hour = 60 * 60 * 1000;

  it('counts only finished games within the last 12 hours and groups by winner', () => {
    const games = [
      fixture(now - 3 * hour, now - 2.5 * hour, 'good'),
      fixture(now - 2 * hour, now - 1 * hour, 'wolf'),
      fixture(now - 1 * hour, now - 0.5 * hour, 'good'),
      fixture(now - 20 * hour, now - 19 * hour, 'wolf'),
      fixture(now - 1 * hour),
    ];
    expect(tonightTally(games, now)).toEqual({ total: 3, good: 2, wolf: 1, other: 0 });
  });

  it('keeps third camp and draws in the other bucket', () => {
    const games = [fixture(now - hour, now - 1000, 'good'), fixture(now - hour, now - 2000, 'draw')];
    expect(tonightTally(games, now)).toEqual({ total: 2, good: 1, wolf: 0, other: 1 });
  });

  it('returns zeros when there are no games tonight', () => {
    expect(tonightTally([], now)).toEqual({ total: 0, good: 0, wolf: 0, other: 0 });
    expect(tonightTally([fixture(now - 30 * hour, now - 29 * hour, 'good')], now).total).toBe(0);
  });
});