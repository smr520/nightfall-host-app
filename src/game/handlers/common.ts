import type { ActionContext } from '../action-context';
import type { Game, NightCall } from '../types';
import { nightCallIdentityConfirmed } from '../night';

/** 记录天亮时需要额外判定出局的座位，例如咒狐命中、纯白之夜查验到狼人。 */
export function addCheckDeath(g: Game, seat: number) {
  g.night.checkDeaths = [...new Set([...(g.night.checkDeaths ?? []), seat])];
}

/** 采用「夜间确认」流程时，执行本步行动前必须先确认本步座位。 */
export function requireNightIdentity(ctx: ActionContext, g: Game, call: NightCall) {
  if (g.rules.flow?.identityCheck !== 'during-night') return;
  ctx.demand(nightCallIdentityConfirmed(g, call), '请先确认本步身份，再执行夜间行动');
}

