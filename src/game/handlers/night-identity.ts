import { ROLES, isVillager, isWolf } from '../roles';
import type { ActionContext, ActionOf } from '../action-context';
import type { Game } from '../types';
import { assignNightCallIdentity, callIdentitySeats, nightCallIdentityConfirmed } from '../night';
import { requireNightIdentity } from './common';

/** 身份确认、夜间确认座位、舞者、盗宝大师、九尾猎杀与白泽传承。 */

export function applyConfirmIdentity(ctx: ActionContext, g: Game, action: ActionOf<'confirm-identity'>) {
  ctx.requireStage(g, 'identity-check');
  ctx.player(g, action.seat);
  const confirmed = g.identityConfirmed ?? [];
  ctx.demand(!confirmed.includes(action.seat), `${action.seat} 号身份已经确认`);
  const next = [...confirmed, action.seat].sort((left, right) => left - right);
  g.identityConfirmed = next;
  ctx.log(g, `${action.seat} 号完成身份确认`, `身份确认：${action.seat} 号`);
  if (next.length !== g.players.length) return;
  ctx.log(g, '全部玩家身份确认完毕，开始第一夜', '身份确认完成，开始第一夜');
  ctx.nextNightCall(g, null);
}

export function applyAssignNightIdentity(ctx: ActionContext, g: Game, action: ActionOf<'assign-night-identity'>) {
  ctx.requireStage(g, action.callId);
  ctx.demand(g.rules.flow?.identityCheck === 'during-night', '当前对局未启用夜间身份确认');
  ctx.demand(!nightCallIdentityConfirmed(g, action.callId), '本步身份已经确认');
  ctx.demand(Array.isArray(action.seats), '身份座位格式无效');
  ctx.demand(new Set(action.seats).size === action.seats.length, '身份座位不能重复');
  action.seats.forEach(seat => ctx.player(g, seat));
  const expected = callIdentitySeats(g, action.callId);
  ctx.demand(action.seats.length === expected.length, `请选择 ${expected.length} 个座位`);
  const confirmed = new Set(g.identityConfirmed ?? []);
  ctx.demand(
    expected.filter(seat => confirmed.has(seat)).every(seat => action.seats.includes(seat)),
    '已确认的本步座位不能移除；请先撤回上一步',
  );
  ctx.demand(
    action.seats.filter(seat => !expected.includes(seat)).every(seat => !confirmed.has(seat)),
    '不能把本步角色放到已确认的其它身份座位；请先撤回上一步',
  );
  assignNightCallIdentity(g, action.callId, action.seats);
}

export function applyDance(ctx: ActionContext, g: Game, action: ActionOf<'dance'>) {
  ctx.requireStage(g, 'dancer');
  requireNightIdentity(ctx, g, 'dancer');
  ctx.demand(ctx.actor(g, 'dancer'), '舞者已出局，本夜无需共舞');
  ctx.demand(action.seats.length === 3, '舞池必须选择三名玩家');
  ctx.demand(new Set(action.seats).size === 3, '舞池玩家不能重复');
  const visited = g.special?.danceVisited ?? [];
  action.seats.forEach(seat => {
    ctx.demand(ctx.player(g, seat).alive, '只能选择存活玩家');
    ctx.demand(!visited.includes(seat), `${seat} 号已经进过舞池，整局只能进一次`);
  });
  const pool = [...action.seats].sort((a, b) => a - b);
  g.special = { ...(g.special ?? {}), dance: { pool }, danceVisited: [...visited, ...action.seats] };
  ctx.log(g, `舞池：${pool.map(seat => `${seat} 号`).join('、')}`);
  ctx.nextNightCall(g, 'dancer');
}

export function applyBorrow(ctx: ActionContext, g: Game, action: ActionOf<'borrow'>) {
  ctx.requireStage(g, 'treasure-master');
  requireNightIdentity(ctx, g, 'treasure-master');
  const treasure = g.special?.treasure;
  ctx.demand(treasure, '本局没有底牌记录，无法借用');
  ctx.demand(treasure!.reserve.includes(action.card), '只能借用底牌中的身份');
  ctx.demand(action.card !== treasure!.lastBorrowed, '不能连续两夜借用同一张底牌');
  g.special!.treasure = { ...treasure!, borrowed: action.card };
  ctx.log(g, `盗宝大师今晚借用：${ROLES[action.card].name}${action.card === 'medium' ? '（查验结果见私密提示）' : ''}`);
}

export function applyHunt(ctx: ActionContext, g: Game) {
  ctx.requireStage(g, 'discussion');
  const nine = ctx.actor(g, 'nine-tails');
  ctx.demand(nine, '九尾已出局，不能发动猎杀时刻');
  const marked = ctx.alive(g).filter(p => (g.special?.marks?.[p.seat] ?? 0) > 0);
  const a = 1 + marked.length;
  const b = ctx.alive(g).length - a;
  if (a <= b) {
    ctx.log(g, `九尾猎杀时刻：A（九尾与标记）=${a}，B（其余）=${b}，未达成`, '九尾发动猎杀时刻，未达成');
    return;
  }
  const victims = ctx.alive(g).filter(p => p.seat !== nine!.seat && !marked.some(mark => mark.seat === p.seat));
  victims.forEach(p => ctx.kill(g, p.seat, 'hunt'));
  const seats = victims.map(p => `${p.seat} 号`).join('、');
  ctx.log(g, `九尾猎杀时刻成功：A=${a}，B=${b}；${seats}出局且不能发动技能`, `九尾猎杀时刻：${seats}出局`);
  g.resume = 'night';
  ctx.advance(g);
}

export function applyHeir(ctx: ActionContext, g: Game, action: ActionOf<'heir'>) {
  ctx.requireStage(g, 'heir');
  ctx.demand(action.target !== null, '必须指定一名存活玩家为继承人');
  ctx.target(g, action.target);
  const pending = g.pending.shift()!;
  const heirSeat = action.target;
  ctx.demand(heirSeat !== pending.seat, '不能选择白泽自己');
  const heir = ctx.player(g, heirSeat!);
  const kind = isWolf(heir.role) ? 'wolf' : isVillager(heir.role) ? 'villager' : 'god';
  g.special = { ...(g.special ?? {}), heir: { seat: heir.seat, kind } };
  const label = kind === 'villager' ? '平民（神民双阵营）' : kind === 'god' ? '神职（夜间出局后延迟到投票结束）' : '狼人阵营（不受影响）';
  ctx.log(g, `白泽传承：${heir.seat} 号（${ROLES[heir.role].name}）为继承人 · ${label}`);
  ctx.advance(g);
}