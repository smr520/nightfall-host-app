import { campChanges, reportIdentity, voteRounds } from '../src/ui/game/recapModel';
import { applyAction, createGame } from '../src/game/engine';
import { DEFAULT_RULES } from '../src/game/config';
import type { Event, Role } from '../src/game/types';

const roles: Role[] = ['wolf', 'wolf', 'villager', 'villager', 'seer', 'witch'];
const players = roles.map(role => ({ role, name: '' }));

it('从真实计票事件恢复最终选择，正式结果保留警长权重', () => {
  let g = createGame('测试', '六人局', players, { ...DEFAULT_RULES, sheriff: false });
  g.stage = 'discussion';
  g.sheriff = 1;
  g = applyAction(g, { type: 'start-exile' });
  g = applyAction(g, { type: 'ballots', voters: [1, 3, 4], target: 2 });
  g = applyAction(g, { type: 'ballot', voter: 4, target: 5 });
  g = applyAction(g, { type: 'ballots', voters: [2, 5, 6], target: null });
  expect(voteRounds(g.events)).toHaveLength(0);
  const voteDay = g.day;
  g = applyAction(g, { type: 'count' });
  const [round] = voteRounds(g.events);
  expect(round.ballots).toEqual(new Map([[2, [1, 3]], [5, [4]], [0, [2, 5, 6]]]));
  expect(round.summary).toContain('2.5');
  expect(campChanges(g, voteDay)).toContainEqual({ group: '狼人', lost: [2], total: 2, remaining: 1 });
  expect(campChanges(g, voteDay + 1)).toContainEqual({ group: '狼人', lost: [], total: 2, remaining: 1 });
});

it('长图只写入逐夜核实的身份或阵营，不公开预排角色', () => {
  const g = createGame('测试', '六人局', players, { ...DEFAULT_RULES, flow: { identityCheck: 'during-night' } });
  g.identityConfirmed = [1, 2, 5];
  expect(g.players.map(p => reportIdentity(g, p))).toEqual(['狼人阵营', '狼人阵营', '待核对', '待核对', '预言家', '待核对']);
});

it('逐人票型按最终选择分组，改票覆盖批量选择，PK 独立计数', () => {
  const lines = ['1 号、2 号投给 3 号', '2 号投给 4 号', '3 号弃票', '4 号弃票', '放逐第 1 轮：3号 1票，4号 1票',
    '平票 PK：3、4 号', '1 号、2 号投给 4 号', '放逐第 2 轮：4号 2票', '1 号投给 3 号'];
  const events = lines.map((text, id): Event => ({ id, day: 1, at: id, text, publicText: text, stage: 'exile-vote' }));
  const rounds = voteRounds(events);
  expect(rounds).toHaveLength(2);
  expect(rounds[0].ballots).toEqual(new Map([[3, [1]], [4, [2]], [0, [3, 4]]]));
  expect(rounds[1].ballots).toEqual(new Map([[4, [1, 2]]]));
});
