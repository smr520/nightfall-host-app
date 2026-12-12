import { DEFAULT_RULES } from '../../game/config';
import { applyAction, createGame } from '../../game/engine';
import type { Action, Game, Role, Session } from '../../game/types';

export function rehearsal(): Session {
  const roles: Role[] = ['wolf', 'wolf', 'wolf', 'wolf', 'villager', 'villager', 'villager', 'villager', 'seer', 'witch', 'hunter', 'idiot'];
  const current = createGame('模拟练习 · 不存档', '预女猎白', roles.map((role, i) => ({ role, name: `${i + 1}号玩家` })),
    { ...DEFAULT_RULES, flow: { identityCheck: 'after-deal' } });
  return { current, undo: [], redo: [] };
}

type Lesson = { tip: string; actions: Action[] };

// Demonstrations go through the same engine as a tap. A group of votes is one undo step.
export function lesson(g: Game): Lesson | undefined {
  const alive = g.players.filter(p => p.alive);
  const wolf = alive.find(p => p.role === 'wolf');
  const villager = alive.find(p => p.role === 'villager');
  switch (g.stage) {
    case 'wolves': return { tip: `请大家闭眼。等狼队用手势统一意见，点选${villager ? ` ${villager.seat} 号` : '空刀'}。别念座号。`, actions: [{ type: 'wolves', target: villager?.seat ?? null }] };
    case 'seer': return { tip: `示范查验 ${wolf?.seat ?? '空'} 号。用手势单独反馈结果，再请预言家闭眼。`, actions: [{ type: 'seer', target: wolf?.seat ?? null }] };
    case 'witch': return g.day === 1 && g.night.knife
      ? { tip: '向女巫示意今晚的目标。本桌不能同夜双药，示范只用解药。', actions: [{ type: 'witch', save: true, poison: null }] }
      : { tip: '解药用过后不要再提示目标。这次不用药。', actions: [{ type: 'witch', save: false, poison: null }] };
    case 'dawn': return { tip: g.day === 1 ? '先在自己屏幕核对结算。本桌首日先竞选警长，再宣布昨夜结果。' : '先在自己屏幕核对结算，只公布昨夜结果，不公开原因。', actions: [{ type: 'dawn' }] };
    case 'sheriff-signup': return { tip: '点亮 1、2 号，模拟两人发言后都留在警上。', actions: [{ type: 'signup', seats: [1, 2] }] };
    case 'sheriff-vote':
    case 'exile-vote': {
      const vote = g.vote;
      if (!vote) return;
      const voters = vote.voters.filter(n => vote.ballots[n] === undefined);
      if (!voters.length) return { tip: '核对票型和警长票权，确认后计票。', actions: [{ type: 'count' }] };
      const target = vote.kind === 'sheriff' ? vote.candidates[1] ?? vote.candidates[0] : vote.candidates.find(n => n === wolf?.seat) ?? vote.candidates[0];
      return { tip: `示范把余票投给 ${target} 号，本人如在投票席则弃票。已有的票不会改变。`, actions: voters.map(voter => ({ type: 'ballot', voter, target: voter === target ? null : target })) };
    }
    case 'dawn-announcement': return { tip: '现在可以宣布昨夜结果。只念公开台词，保留出局原因。', actions: [{ type: 'announce-dawn' }] };
    case 'discussion': return { tip: '任选一位试用发言计时和全屏展示。发言结束后进入放逐投票。', actions: [{ type: 'start-exile' }] };
    case 'badge': return { tip: '先问警长如何处理警徽。示范选择撕毁。', actions: [{ type: 'badge', target: null }] };
    case 'last-words': return { tip: '向出局玩家确认是否留遗言。示范放弃。', actions: [{ type: 'last-words', speak: false }] };
    case 'hunter': return { tip: '示范放弃发动技能。', actions: [{ type: 'hunter', target: null }] };
  }
}

export function practiceStep(session: Session, actions: Action[]): Session {
  const current = actions.reduce((game, action) => applyAction(game, action), session.current);
  return { current, undo: [...session.undo, session.current].slice(-50), redo: [] };
}
