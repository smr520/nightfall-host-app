import { ROLES, isCallScheduled, isWolf, type RoleMeta } from '../roles';
import type { ActionContext, ActionOf } from '../action-context';
import type { Game, NightCall } from '../types';
import { requireNightIdentity, addCheckDeath } from './common';

type CallHandler = (ctx: ActionContext, g: Game, action: ActionOf<'call'>, meta: RoleMeta) => void;

/** 四类只做「查验并告知主持人」的角色：结果仅进记录，不直接出局。 */
const checkCall: CallHandler = (ctx, g, action, meta) => {
  const call = action.callId;
  const targetSeat = action.target;
  if (targetSeat === null) ctx.log(g, `${meta.name}：本夜不查验`);
  else {
    const checked = ctx.player(g, targetSeat);
    if (call === 'wolf-shaman') ctx.demand(!isWolf(checked.role), '狼巫只能查验非狼人阵营玩家');
    const observed = call === 'medium' && checked.role === 'treasure-master' && g.special?.treasure?.borrowed
      ? g.special.treasure.borrowed
      : checked.role;
    ctx.log(g, `${meta.name}查验 ${targetSeat} 号：${ROLES[observed].name}；仅主持人可见`);
    if (g.day >= 2 && call === 'pure-white' && isWolf(checked.role)) addCheckDeath(g, targetSeat);
    if (g.day >= 2 && call === 'wolf-shaman' && checked.role === 'pure-white') addCheckDeath(g, targetSeat);
  }
};

/** 特殊角色的夜间行动处理。未列入的角色只记录目标。 */
const CALL_HANDLERS: Partial<Record<NightCall, CallHandler>> = {
  'nine-tails': (ctx, g, action) => {
    const markTarget = action.target;
    ctx.demand(markTarget !== null, '九尾每夜必须标记一名玩家');
    ctx.addMark(g, markTarget!);
    ctx.log(g, `九尾标记 ${markTarget} 号（共 ${g.special?.marks?.[markTarget!] ?? 1} 层）`);
  },
  baize: (ctx, g, action) => {
    if (action.target === null) ctx.log(g, '白泽：本夜不清除标记');
    else {
      const cleared = g.special?.marks?.[action.target] ?? 0;
      if (g.special?.marks) delete g.special.marks[action.target];
      ctx.log(g, `白泽清除 ${action.target} 号的 ${cleared} 层标记`);
    }
  },
  'mech-wolf': (ctx, g, action) => {
    ctx.demand(!g.special?.mechLearned, '机械狼整局只能学习一次');
    if (action.target === null) ctx.log(g, '机械狼：本夜不学习');
    else {
      const learned = ctx.player(g, action.target).role;
      g.special = { ...(g.special ?? {}), mechLearned: learned };
      ctx.log(g, `机械狼学习 ${action.target} 号：${ROLES[learned].name}；仅主持人可见`);
    }
  },
  'treasure-master': (ctx, g, action) => {
    ctx.demand(g.special?.treasure?.borrowed != null, '请先选择今晚借用的底牌');
    ctx.log(g, `盗宝大师借用${ROLES[g.special!.treasure!.borrowed!].name}：${action.target === null ? '本夜不使用' : `${action.target} 号`}`);
  },
  poisoner: (ctx, g, action) => {
    const used = g.special?.poisonerUsed === true;
    ctx.demand(action.target === null || !used, '毒师的毒药整局只有一瓶');
    if (action.target !== null) g.special = { ...(g.special ?? {}), poisonerUsed: true };
    ctx.log(g, `毒师：${action.target === null ? '本夜不用毒' : `毒 ${action.target} 号（整局唯一一瓶）`}`);
  },
  dreamer: (ctx, g, action) => {
    const targetSeat = action.target;
    ctx.demand(targetSeat !== null || !ctx.actor(g, 'dreamer'), '摄梦人本夜必须选择梦游者');
    if (targetSeat === null) ctx.log(g, '摄梦人：本夜不选择梦游者');
    else ctx.log(g, `摄梦人：${targetSeat} 号梦游${g.special?.dreamerLast === targetSeat ? '（连续第二夜，天亮时梦亡）' : ''}`);
  },
  nightmare: (ctx, g, action) => {
    const targetSeat = action.target;
    ctx.demand(targetSeat !== null || !ctx.actor(g, 'nightmare'), '噩梦之影本夜必须选择恐惧目标');
    if (targetSeat === null) ctx.log(g, '噩梦之影：本夜不恐惧');
    else {
      ctx.demand(g.special?.nightmareLast !== targetSeat, '不能连续两夜恐惧同一目标');
      const fearedPlayer = ctx.player(g, targetSeat);
      ctx.log(g, `噩梦之影恐惧 ${targetSeat} 号${isWolf(fearedPlayer.role) ? '（狼队今晚无法袭击）' : '（目标当夜技能失效）'}`);
    }
  },
  'hunter-demon': (ctx, g, action) => {
    const targetSeat = action.target;
    ctx.demand(targetSeat !== null || !ctx.actor(g, 'hunter-demon'), '猎魔人本夜必须选择狩猎目标');
    if (targetSeat === null) ctx.log(g, '猎魔人：本夜不狩猎');
    else ctx.log(g, `猎魔人狩猎 ${targetSeat} 号`);
  },
  'light-earl': (ctx, g, action) => {
    const targetSeat = action.target;
    ctx.demand(targetSeat !== null || !ctx.actor(g, 'light-earl'), '流光伯爵本夜必须选择庇护目标');
    if (targetSeat === null) ctx.log(g, '流光伯爵：本夜不庇护');
    else {
      ctx.demand(targetSeat !== ctx.actor(g, 'light-earl')?.seat, '流光伯爵不能庇护自己');
      ctx.demand(g.special?.lightEarlLast !== targetSeat, '不能连续两夜庇护同一人');
      ctx.log(g, `流光伯爵庇护 ${targetSeat} 号`);
    }
  },
  gargoyle: (ctx, g, action) => {
    const targetSeat = action.target;
    if (targetSeat === null) ctx.log(g, '石像鬼：本夜不查验');
    else {
      const gargoyle = ctx.actor(g, 'gargoyle');
      ctx.demand(gargoyle && targetSeat !== gargoyle.seat, '石像鬼不能查验自己');
      const checked = g.special?.gargoyleChecked ?? [];
      ctx.demand(!checked.includes(targetSeat), `${targetSeat} 号已经查验过`);
      g.special = { ...(g.special ?? {}), gargoyleChecked: [...checked, targetSeat] };
      ctx.log(g, `石像鬼查验 ${targetSeat} 号：${ROLES[ctx.player(g, targetSeat).role].name}；仅主持人可见`);
    }
  },
  'pure-white': checkCall,
  'wolf-shaman': checkCall,
  'magic-mirror': checkCall,
  medium: checkCall,
};

/** 夜间通用行动入口：先做本步的流程校验，再按角色分发给对应处理。 */
export function applyCall(ctx: ActionContext, g: Game, action: ActionOf<'call'>) {
  const call = action.callId as NightCall;
  ctx.demand(g.nightCalls.includes(call), '这个行动不在本局流程里');
  ctx.demand(!['wolves', 'guard', 'seer', 'witch', 'dancer'].includes(call), call === 'dancer' ? '舞者请使用舞池操作' : '基础角色请使用对应行动，不能跳过技能校验');
  ctx.requireStage(g, call);
  requireNightIdentity(ctx, g, call);
  ctx.target(g, action.target);
  const meta = call === 'wolves' ? ROLES.wolf : ROLES[call];
  ctx.demand(ctx.callActorAlive(g, call) || action.target === null, '行动角色已出局，只能空过');
  ctx.demand(isCallScheduled(call, g.day), meta.night?.firstNightOnly ? '这个技能只能在首夜行动' : `这个技能从第 ${meta.night?.fromNight ?? 1} 夜开始行动`);
  const handler = CALL_HANDLERS[call];
  if (handler) handler(ctx, g, action, meta);
  else ctx.log(g, `${meta.name}：${action.target === null ? '本夜不行动' : `${action.target} 号`}${meta.night ? `（${meta.night.targetLabel}）` : ''}`);
  g.night.targets[call] = action.target;
  ctx.nextNightCall(g, call);
}