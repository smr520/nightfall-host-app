import type { ActionContext, ActionOf } from '../action-context';
import type { Game } from '../types';
import { tableRules } from '../table-rules';

/** 白天：警长竞选、放逐投票、计票、跳过放逐与主持备忘。 */

export function applySignup(ctx: ActionContext, g: Game, action: ActionOf<'signup'>) {
  ctx.requireStage(g, 'sheriff-signup');
  ctx.demand(new Set(action.seats).size === action.seats.length, '参选名单重复');
  action.seats.forEach(n => ctx.demand(ctx.canVote(ctx.player(g, n)), '参选人必须存活且未翻牌'));
  g.signup = [...action.seats];
  ctx.log(g, `最终上警：${action.seats.join('、') || '无人'}`, `最终上警：${action.seats.join('、') || '无人'}`);
  if (action.seats.length < 2) {
    g.sheriff = action.seats[0] ?? null;
    g.sheriffDone = true;
    ctx.log(g, g.sheriff ? `${g.sheriff} 号直接当选警长` : '无人上警，警徽流失', g.sheriff ? `${g.sheriff} 号当选警长` : '警徽流失');
    ctx.afterSheriff(g);
  } else {
    g.vote = ctx.makeVote(g, 'sheriff', action.seats);
    g.stage = 'sheriff-vote';
  }
}

export function applyBallot(ctx: ActionContext, g: Game, action: ActionOf<'ballot'>) {
  ctx.requireStage(g, 'sheriff-vote', 'exile-vote');
  ctx.demand(g.vote?.kind !== 'exile' || tableRules(g.rules).exileRecord !== 'quick', '本轮使用快速放逐，请直接记录被票出者');
  ctx.demand(g.vote && g.vote.voters.includes(action.voter), '该玩家没有本轮投票权');
  ctx.demand(action.target === null || g.vote!.candidates.includes(action.target), '只能投给本轮候选人');
  ctx.demand(
    action.target === null
      || g.vote!.kind !== 'exile'
      || tableRules(g.rules).exileSelfVote
      || action.target !== action.voter,
    '放逐投票不能投给自己；如本桌允许，请先在桌规中开启',
  );
  const previous = g.vote!.ballots[action.voter];
  g.vote!.ballots[action.voter] = action.target;
  ctx.moveVoteMark(g, action.voter, previous, action.target);
  if (action.target !== null && ctx.nineTailsVoter(g, action.voter)) ctx.log(g, `九尾投票标记 ${action.target} 号`);
  ctx.log(g, `${action.voter} 号${action.target === null ? '弃票' : `投给 ${action.target} 号`}`, `${action.voter} 号${action.target === null ? '弃票' : `投给 ${action.target} 号`}`);
}

export function applyBallots(ctx: ActionContext, g: Game, action: ActionOf<'ballots'>) {
  ctx.requireStage(g, 'sheriff-vote', 'exile-vote');
  ctx.demand(g.vote?.kind !== 'exile' || tableRules(g.rules).exileRecord !== 'quick', '本轮使用快速放逐，请直接记录被票出者');
  ctx.demand(Array.isArray(action.voters) && action.voters.length > 0, '请至少选择一名投票人');
  ctx.demand(new Set(action.voters).size === action.voters.length, '投票人名单重复');
  action.voters.forEach(voter => ctx.demand(g.vote && g.vote.voters.includes(voter), `${voter} 号没有本轮投票权`));
  ctx.demand(action.target === null || g.vote!.candidates.includes(action.target), '只能投给本轮候选人');
  ctx.demand(
    action.target === null
      || g.vote!.kind !== 'exile'
      || tableRules(g.rules).exileSelfVote
      || !action.voters.includes(action.target),
    '放逐投票不能投给自己；如本桌允许，请先在桌规中开启',
  );
  action.voters.forEach(voter => {
    ctx.moveVoteMark(g, voter, g.vote!.ballots[voter], action.target);
    g.vote!.ballots[voter] = action.target;
  });
  const seats = [...action.voters].sort((a, b) => a - b).map(seat => `${seat} 号`).join('、');
  const summary = `${seats}${action.target === null ? '弃票' : `投给 ${action.target} 号`}`;
  ctx.log(g, summary, summary);
}

export function applyCount(ctx: ActionContext, g: Game) {
  ctx.requireStage(g, 'sheriff-vote', 'exile-vote');
  const v = g.vote!;
  ctx.demand(v.kind !== 'exile' || tableRules(g.rules).exileRecord !== 'quick', '本轮使用快速放逐，请直接记录被票出者');
  ctx.demand(v.voters.every(n => Object.prototype.hasOwnProperty.call(v.ballots, n)), '还有未录入的投票，请明确选择弃票或目标');
  const totals = ctx.tally(g);
  const max = Math.max(0, ...totals.map(t => t.votes));
  const tied = totals.filter(t => t.votes === max).map(t => t.seat);
  const summary = totals.map(t => `${t.seat}号 ${t.votes}票`).join('，');
  ctx.log(g, `${v.kind === 'sheriff' ? '警长' : '放逐'}第 ${v.round} 轮：${summary || '无人有投票权'}`, summary);
  const tieRule = v.kind === 'sheriff' ? tableRules(g.rules).sheriffTie : tableRules(g.rules).exileTie;
  if (max > 0 && tied.length > 1 && v.round === 1 && tieRule === 'pk') {
    g.vote = ctx.makeVote(g, v.kind, tied, 2);
    ctx.log(g, `平票 PK：${tied.join('、')} 号`, `平票 PK：${tied.join('、')} 号`);
    return;
  }
  const elected = max > 0 && tied.length === 1 ? tied[0] : null;
  if (v.kind === 'sheriff') {
    g.sheriff = elected;
    g.sheriffDone = true;
    ctx.log(g, elected === null ? '本轮无当选人，警徽流失' : `${elected} 号当选警长`, elected === null ? '警徽流失' : `${elected} 号当选警长`);
    ctx.afterSheriff(g);
  } else if (elected !== null) ctx.exile(g, elected);
  else {
    ctx.log(g, '本轮无人被放逐', '本轮无人被放逐');
    ctx.resolveDelayedDeaths(g);
    g.resume = 'night';
    ctx.advance(g);
  }
}

export function applyExileResult(ctx: ActionContext, g: Game, action: ActionOf<'exile-result'>) {
  ctx.requireStage(g, 'exile-vote');
  const vote = g.vote;
  ctx.demand(vote?.kind === 'exile', '当前不是放逐记录');
  ctx.demand(tableRules(g.rules).exileRecord === 'quick', '本局使用逐人计票，不能直接记录放逐结果');
  ctx.demand(action.target === null || vote!.candidates.includes(action.target), '只能记录本轮候选人为放逐结果');
  if (action.target !== null) {
    ctx.exile(g, action.target);
    return;
  }
  ctx.log(g, '本轮无人被放逐', '本轮无人被放逐');
  ctx.resolveDelayedDeaths(g);
  g.resume = 'night';
  ctx.advance(g);
}

export function applyStartExile(ctx: ActionContext, g: Game) {
  ctx.requireStage(g, 'discussion');
  const vote = ctx.makeVote(g, 'exile', ctx.alive(g).filter(p => !p.exposed).map(p => p.seat));
  g.vote = tableRules(g.rules).exileRecord === 'quick' ? { ...vote, voters: [], ballots: {} } : vote;
  g.stage = 'exile-vote';
  const quick = tableRules(g.rules).exileRecord === 'quick';
  ctx.log(g, quick ? '开始快速放逐记录' : '开始放逐投票', quick ? '开始快速放逐记录' : '开始放逐投票');
}

export function applyNextNight(ctx: ActionContext, g: Game) {
  ctx.requireStage(g, 'discussion');
  ctx.log(g, '主持人确认跳过放逐，进入下一夜', '本日不放逐');
  ctx.resolveDelayedDeaths(g);
  g.resume = 'night';
  ctx.advance(g);
}

export function applyNote(ctx: ActionContext, g: Game, action: ActionOf<'note'>) {
  ctx.demand(typeof action.text === 'string' && action.text.trim().length > 0, '请填写备忘内容');
  ctx.demand(action.text.trim().length <= 1200, '备忘内容不能超过 1200 字');
  ctx.log(g, `主持备忘：${action.text.trim()}`);
}