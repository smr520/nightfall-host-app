import type { Action, Game } from './types';
import type { ActionContext } from './action-context';
import { createDeathActionHandlers } from './death-action-handlers';
import {
  applyGuard, applySeer, applySkipNight, applyWitch, applyWolves,
} from './handlers/night-basic';
import { applyCall } from './handlers/night-calls';
import {
  applyAssignNightIdentity, applyBorrow, applyConfirmIdentity, applyDance, applyHeir, applyHunt,
} from './handlers/night-identity';
import { applyAnnounceDawn, applyDawn, applyLastWords, applySetDawnDeaths } from './handlers/dawn';
import {
  applyBallot, applyBallots, applyCount, applyExileResult, applyNextNight, applyNote, applySignup, applyStartExile,
} from './handlers/day';

/**
 * 一次操作的分发入口。
 * 夜间基础行动、特殊角色技能、身份确认、天亮与白天流程分别放在 handlers/ 下的模块里。
 */
export function createActionHandlers(ctx: ActionContext) {
  const death = createDeathActionHandlers(ctx);

  function dispatch(g: Game, action: Action) {
    switch (action.type) {
      case 'skip-night': applySkipNight(ctx, g, action); break;
      case 'guard': applyGuard(ctx, g, action); break;
      case 'wolves': applyWolves(ctx, g, action); break;
      case 'seer': applySeer(ctx, g, action); break;
      case 'witch': applyWitch(ctx, g, action); break;
      case 'call': applyCall(ctx, g, action); break;
      case 'confirm-identity': applyConfirmIdentity(ctx, g, action); break;
      case 'assign-night-identity': applyAssignNightIdentity(ctx, g, action); break;
      case 'dance': applyDance(ctx, g, action); break;
      case 'borrow': applyBorrow(ctx, g, action); break;
      case 'hunt': applyHunt(ctx, g); break;
      case 'heir': applyHeir(ctx, g, action); break;
      case 'dawn': applyDawn(ctx, g); break;
      case 'set-dawn-deaths': applySetDawnDeaths(ctx, g, action); break;
      case 'announce-dawn': applyAnnounceDawn(ctx, g); break;
      case 'last-words': applyLastWords(ctx, g, action); break;
      case 'signup': applySignup(ctx, g, action); break;
      case 'ballot': applyBallot(ctx, g, action); break;
      case 'ballots': applyBallots(ctx, g, action); break;
      case 'count': applyCount(ctx, g); break;
      case 'exile-result': applyExileResult(ctx, g, action); break;
      case 'start-exile': applyStartExile(ctx, g); break;
      case 'next-night': applyNextNight(ctx, g); break;
      case 'hunter': death.hunter(g, action); break;
      case 'shot': death.shot(g, action); break;
      case 'link': death.link(g, action); break;
      case 'badge': death.badge(g, action); break;
      case 'explode': death.explode(g, action); break;
      case 'ruling': death.ruling(g, action); break;
      case 'note': applyNote(ctx, g, action); break;
      case 'finish': death.finish(g, action); break;
    }
  }

  return { dispatch };
}