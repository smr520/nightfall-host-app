import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { redoSession, undoSession } from '../src/game/session';
import { hostNarration } from '../src/game/narration';
import { rehearsal, lesson, practiceStep } from '../src/ui/game/rehearsal';
import { playerRecord } from '../src/ui/game/PlayerRecord';
import { ReadAloud } from '../src/ui/game/ReadAloud';
import { androidTools } from '../src/ui/game/nightfallTools';

jest.mock('../src/ui/game/nightfallTools', () => ({ androidTools: {
  speak: jest.fn().mockResolvedValue(true), stop: jest.fn(),
} }));

it('完整模拟四轮，批量投票可整体撤回、重做', () => {
  let session = rehearsal();
  const seen = new Set<string>();
  for (let i = 0; i < 50 && session.current.stage !== 'ended'; i++) {
    const before = session;
    seen.add(session.current.stage);
    const next = lesson(session.current)!;
    session = practiceStep(session, next.actions);
    if (next.actions.length > 1) {
      const undone = undoSession(session)!;
      expect(undone.current).toEqual(before.current);
      expect(redoSession(undone)!.current).toEqual(session.current);
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['sheriff-vote', 'badge', 'exile-vote', 'discussion']));
  expect(session.current).toMatchObject({ stage: 'ended', day: 4, winner: 'good' });
});

it('同名玩家只计算明确选择的座位，跳过平局和未核实身份', () => {
  const g = rehearsal().current;
  const ended = { ...g, stage: 'ended' as const, winner: 'good' as const, players: g.players.map(p => ({ ...p, name: '同名' })) };
  const stats = playerRecord([
    { ...ended, id: 'a' }, { ...ended, id: 'b' }, { ...ended, id: 'c', winner: 'draw' },
    { ...ended, id: 'd', identityConfirmed: [], rules: { ...g.rules, flow: { identityCheck: 'during-night' } } },
    { ...ended, id: 'not-picked' },
  ], new Map([['a', 5], ['b', 1], ['c', 3], ['d', 9]]));
  expect(stats).toMatchObject({ played: 2, wins: 1, excluded: 2 });
  expect(stats.stats.size).toBe(2);
});

it('自动口播等主持确认后再闭眼，不播报目标、手记或天亮结果', async () => {
  let renderer!: TestRenderer.ReactTestRenderer;
  let s = rehearsal();
  const render = (night: boolean) => {
    const narration = hostNarration(s.current, '', { selected: 5 });
    return <ReadAloud text={narration.spoken} turn={s.current.stage} night={night} />;
  };
  await act(async () => { renderer = TestRenderer.create(render(true)); });
  const speak = jest.mocked(androidTools!.speak);
  expect(speak).not.toHaveBeenCalled();
  await act(async () => { renderer.root.findAllByProps({ accessibilityLabel: '夜间自动' })[0].props.onPress(); });
  expect(speak.mock.calls[0][0]).not.toContain('狼人请闭眼');
  for (let i = 0; i < 3; i++) {
    s = practiceStep(s, lesson(s.current)!.actions);
    await act(async () => { renderer.update(render(i < 2)); });
  }
  expect(speak.mock.calls[1][0]).toContain('狼人请闭眼。预言家请睁眼');
  expect(speak.mock.calls.at(-1)?.[0]).toBe('确认完毕，女巫请闭眼。');
  expect(speak.mock.calls.map(call => call[0]).join('')).not.toMatch(/\d|号|刀口是|平安夜|手记/);
  act(() => renderer.unmount());
});
