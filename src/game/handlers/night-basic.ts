import { ROLES, isWolf } from '../roles';
import type { ActionContext, ActionOf } from '../action-context';
import type { Game, NightCall } from '../types';
import { tableRules } from '../table-rules';
import { canSkipNightAction } from '../role-behavior';
import { isFeared } from '../night';
import { addCheckDeath, requireNightIdentity } from './common';

/**
 * 夜间基础角色的行动：狼人、预言家、女巫、守卫，以及跳过当前行动。
 * 其他角色由 night-calls.ts 按角色表分发。
 */

export function applySkipNight(ctx: ActionContext, g: Game, action: ActionOf<'skip-night'>) {
  const call = g.stage as NightCall;
  ctx.demand(g.nightCalls.includes(call), '只能跳过当前夜间行动，不能跳过出局技能或投票结算');
  requireNightIdentity(ctx, g, call);
  const active = ctx.callActorAlive(g, call);
  const mandatoryMessage = call === 'nine-tails'
    ? '九尾每夜必须标记一名玩家'
    : call === 'dancer'
      ? '舞者每夜必须选择三名玩家共舞'
      : call === 'wolves'
        ? '狼人行动本夜必须完成'
        : `${ROLES[call].name}本夜必须行动`;
  ctx.demand(!active || canSkipNightAction(call), mandatoryMessage);
  if (call === 'guard') g.night.guard = null;
  else if (call === 'wolves') g.night.knife = null;
  else if (call === 'seer') g.night.inspect = null;
  else if (call === 'witch') { g.night.save = false; g.night.poison = null; }
  else g.night.targets[call] = null;
  const name = call === 'wolves' ? '狼人行动' : `${ROLES[call].name}行动`;
  ctx.log(g, `跳过${name}；${action.reason?.trim() || (active ? '主持人确认本夜不行动' : '行动角色已出局')}`);
  ctx.nextNightCall(g, call);
}

export function applyGuard(ctx: ActionContext, g: Game, action: ActionOf<'guard'>) {
  ctx.requireStage(g, 'guard');
  requireNightIdentity(ctx, g, 'guard');
  ctx.target(g, action.target);
  const guard = ctx.actor(g, 'guard');
  ctx.demand(guard || action.target === null, '守卫已出局，只能空过');
  ctx.demand(!guard || !isFeared(g, guard.seat), '守卫本夜被恐惧，不能行动');
  ctx.demand(tableRules(g.rules).guardRepeat || action.target === null || action.target !== g.lastGuard, '不能连续两夜守同一人');
  g.night.guard = action.target;
  ctx.log(g, `守卫：${action.target === null ? '空守' : `守护 ${action.target} 号`}`);
  ctx.nextNightCall(g, 'guard');
}

export function applyWolves(ctx: ActionContext, g: Game, action: ActionOf<'wolves'>) {
  ctx.requireStage(g, 'wolves');
  requireNightIdentity(ctx, g, 'wolves');
  ctx.target(g, action.target);
  ctx.demand(g.day !== 1 || tableRules(g.rules).firstNightKnife || action.target === null, '本板首夜仅确认狼队，不能击杀');
  ctx.demand(ctx.knifeActors(g).length > 0 || action.target === null, '没有可动刀的角色，只能空过');
  g.night.knife = action.target;
  ctx.log(g, `狼人：${action.target === null ? '空刀' : `刀 ${action.target} 号`}`);
  ctx.nextNightCall(g, 'wolves');
}

export function applySeer(ctx: ActionContext, g: Game, action: ActionOf<'seer'>) {
  ctx.requireStage(g, 'seer');
  requireNightIdentity(ctx, g, 'seer');
  ctx.target(g, action.target);
  const seer = ctx.actor(g, 'seer');
  ctx.demand(seer || action.target === null, '预言家已出局，只能空过');
  ctx.demand(!seer || !isFeared(g, seer.seat), '预言家本夜被恐惧，不能行动');
  ctx.demand(action.target === null || action.target !== seer?.seat, '预言家不能查验自己');
  g.night.inspect = action.target;
  if (action.target === null) ctx.log(g, '预言家：未查验');
  else {
    const checked = ctx.player(g, action.target);
    ctx.log(g, `预言家查验 ${action.target} 号：${isWolf(checked.role) ? '狼人' : '好人'}`);
    if (checked.role === 'fox') {
      addCheckDeath(g, action.target);
      ctx.log(g, `预言家查验 ${action.target} 号命中咒狐，天亮时出局`);
    }
  }
  ctx.nextNightCall(g, 'seer');
}

export function applyWitch(ctx: ActionContext, g: Game, action: ActionOf<'witch'>) {
  ctx.requireStage(g, 'witch');
  requireNightIdentity(ctx, g, 'witch');
  ctx.target(g, action.poison);
  const witch = ctx.actor(g, 'witch');
  ctx.demand(witch || (!action.save && action.poison === null), '女巫已出局，只能空过');
  ctx.demand(!witch || !isFeared(g, witch.seat), '女巫本夜被恐惧，不能行动');
  ctx.demand(!action.save || g.medicine.save, '解药已用完');
  ctx.demand(action.poison === null || g.medicine.poison, '毒药已用完');
  ctx.demand(!action.save || g.night.knife !== null, '空刀不能使用解药');
  ctx.demand(g.rules.doubleMedicine || !(action.save && action.poison !== null), '本局禁止同夜双药');
  if (action.save && g.night.knife === witch?.seat) ctx.demand(g.rules.selfSave === 'always' || (g.rules.selfSave === 'first' && g.day === 1), '本局规则不允许此时自救');
  g.night.save = action.save;
  g.night.poison = action.poison;
  if (action.save) g.medicine.save = false;
  if (action.poison !== null) g.medicine.poison = false;
  ctx.log(g, `女巫：${action.save ? '使用解药' : '不用解药'}，${action.poison !== null ? `毒 ${action.poison} 号` : '不用毒药'}`);
  ctx.nextNightCall(g, 'witch');
}