import type { Game } from './types';

export type TonightTally = { total: number; good: number; wolf: number; other: number };

/**
 * 桌边连打时的“今晚战绩”：把最近 12 小时内结束的对局按胜负阵营统计。
 * 只统计已结束且已有结果的对局；没有就返回全零。
 */
export function tonightTally(games: Game[], now: number = Date.now()): TonightTally {
  const tally: TonightTally = { total: 0, good: 0, wolf: 0, other: 0 };
  const since = now - 12 * 60 * 60 * 1000;
  for (const game of games) {
    const endedAt = game.endedAt ?? game.startedAt;
    if (endedAt < since || endedAt > now) continue;
    if (game.stage !== 'ended' || !game.winner) continue;
    tally.total += 1;
    if (game.winner === 'good') tally.good += 1;
    else if (game.winner === 'wolf') tally.wolf += 1;
    else tally.other += 1;
  }
  return tally;
}