import type { Game, Player } from '../../game/types';
import { isVillager, isWolfTeam, ROLES } from '../../game/roles';

// A collective wake-up identifies the team, not each wolf's individual card.
export function reportIdentity(game: Game, player: Player) {
  const { role, seat } = player;
  const check = game.rules.flow?.identityCheck;
  if ((check === 'during-night' || check === 'at-nightfall') && !game.identityConfirmed?.includes(seat)) return '待核对';
  if (check === 'during-night' && isWolfTeam(role)) return '狼人阵营';
  if (role === 'treasure-master') {
    const camp = game.special?.treasure?.camp;
    return camp ? `${ROLES[role].name} · ${camp === 'wolf' ? '狼人' : '好人'}` : '待核对';
  }
  return ROLES[role].name;
}

export function groupsFor(game: Game) {
  const groups = new Map<string, number[]>();
  for (const player of game.players) {
    const { role, seat } = player;
    const camp = role === 'treasure-master' && game.special?.treasure ? game.special.treasure.camp : ROLES[role].camp;
    const group = reportIdentity(game, player) === '待核对' ? '待核对' : camp === 'wolf' ? '狼人' : camp === 'third' ? '第三方' : isVillager(role) ? '平民' : '好人特殊身份';
    groups.set(group, [...(groups.get(group) ?? []), seat]);
  }
  return [...groups];
}

export function campChanges(game: Game, day: number) {
  return groupsFor(game).map(([group, seats]) => {
    const members = game.players.filter(p => seats.includes(p.seat));
    const lost = members.filter(p => !p.alive && p.death?.day === day).map(p => p.seat);
    const remaining = members.filter(p => p.alive).length;
    return { group, lost, remaining, total: seats.length };
  });
}

// The archive retains event lines rather than a copy of every ballot object.
// Rely on the engine's completed-round marker, never infer missing votes.
export function voteRounds(events: Game['events']) {
  const rounds: { id: number; label: string; ballots: Map<number, number[]>; summary: string }[] = [];
  const votes = new Map<number, number>();
  let scope = '';
  for (const event of events) {
    if (event.stage !== 'exile-vote' && event.stage !== 'sheriff-vote') continue;
    const key = `${event.day}:${event.stage}`;
    if (scope !== key) votes.clear();
    scope = key;
    const line = event.text.match(/^(\d+ 号(?:、\d+ 号)*)(?:弃票|投给 (\d+) 号)$/);
    if (line && event.publicText === event.text) {
      for (const voter of line[1].match(/\d+/g) ?? []) votes.set(Number(voter), Number(line[2] ?? 0));
    }
    const end = event.text.match(/^(警长|放逐)第 (\d+) 轮：(.+)$/);
    if (!end) continue;
    const ballots = new Map<number, number[]>();
    for (const [from, to] of votes) ballots.set(to, [...(ballots.get(to) ?? []), from]);
    rounds.push({ id: event.id, label: `第 ${event.day} 天 · ${end[1]}${end[2] === '2' ? ' PK' : '首轮'}`, ballots, summary: end[3] });
    votes.clear();
  }
  return rounds;
}
