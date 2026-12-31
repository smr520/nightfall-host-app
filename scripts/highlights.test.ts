import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { BOARD_LIBRARY, boardSeats } from '../src/game/boards';
import { HighlightList } from '../src/ui/game/Highlights';
import { DEFAULT_RULES } from '../src/game/config';
import { createGame } from '../src/game/engine';
import { isWolf } from '../src/game/roles';
import { gameHighlights } from '../src/game/highlights';
import { formatRecap } from '../src/game/recap';
import type { Event, Game, Stage } from '../src/game/types';

const board = BOARD_LIBRARY.find(item => item.id === '12-guard')!;

function fixture(): Game {
  return createGame('高光测试', board.name, boardSeats(board).map((role, index) => ({ name: `P${index + 1}`, role })), DEFAULT_RULES);
}

const ev = (id: number, day: number, stage: Stage, text: string, publicText?: string): Event => ({ id, at: 0, day, stage, text, publicText });

describe('game highlights', () => {
  it('summarises real events without inventing anything', () => {
    const game = fixture();
    const wolfSeat = game.players.find(player => isWolf(player.role))!.seat;
    const goodSeat = game.players.find(player => !isWolf(player.role))!.seat;
    game.events = [
      ev(1, 1, 'dawn-announcement', '主持人确认并公布昨夜结果', '昨夜平安夜'),
      ev(2, 1, 'seer', `预言家查验 ${wolfSeat} 号：狼人`),
      ev(3, 1, 'guard', `守卫：守护 ${goodSeat} 号`),
      ev(4, 1, 'wolves', `狼人：刀 ${goodSeat} 号`),
      ev(5, 2, 'witch', `女巫：使用解药，毒 ${goodSeat} 号`),
      ev(6, 2, 'hunter', '8 号猎人开枪带走 1 号', '8 号猎人开枪带走 1 号'),
      ev(7, 2, 'discussion', '2 号狼人自爆，结束白天', '2 号狼人自爆'),
      ev(8, 2, 'exile-vote', '平票 PK：3、4 号', '平票 PK：3、4 号'),
      ev(9, 2, 'link', '4 号狼美人出局，6 号随之出局', '6 号随之出局'),
      ev(10, 2, 'exile-vote', '5 号白痴翻牌免死，失去投票权', '5 号白痴翻牌免死，失去投票权'),
    ];
    const labels = gameHighlights(game).map(item => item.label);
    expect(labels).toEqual(['平安夜', '预言家查杀', '女巫解药', '女巫毒药', '守中刀口', '猎人开枪', '狼美人殉情', '白痴翻牌免死', '狼人自爆', '平票 PK']);
    const byLabel = new Map(gameHighlights(game).map(item => [item.label, item.detail]));
    expect(byLabel.get('平安夜')).toContain('第 1 天');
    expect(byLabel.get('预言家查杀')).toContain(`${wolfSeat} 号`);
    expect(byLabel.get('守中刀口')).toContain(`${goodSeat} 号`);
    expect(byLabel.get('女巫毒药')).toContain(`${goodSeat} 号`);
    expect(byLabel.get('女巫毒药')).not.toContain('（狼人）');
    expect(byLabel.get('猎人开枪')).toContain('8 号带走 1 号');
  });

  it('stays empty for plain events and does not misread failed checks or unused medicine', () => {
    const game = fixture();
    game.events = [
      ev(1, 1, 'seer', '预言家查验 1 号：好人'),
      ev(2, 1, 'witch', '女巫：不用解药，不用毒药'),
      ev(3, 1, 'guard', '守卫：空守'),
      ev(4, 1, 'wolves', '狼人：刀 5 号'),
    ];
    expect(gameHighlights(game)).toEqual([]);
  });

  it('has no highlights for a game without events', () => {
    expect(gameHighlights(fixture())).toEqual([]);
  });

  it('adds the highlights to the shareable text recap', () => {
    const game = fixture();
    game.events = [ev(1, 1, 'dawn-announcement', '主持人确认并公布昨夜结果', '昨夜平安夜')];
    const message = formatRecap(game);
    expect(message).toContain('本局高光');
    expect(message).toContain('平安夜');
    expect(message.indexOf('本局高光')).toBeLessThan(message.indexOf('时间线'));
    expect(message.indexOf('身份与座位')).toBeLessThan(message.indexOf('本局高光'));
  });
});

describe('highlights card', () => {
  it('renders the highlight labels with details', () => {
    const game = fixture();
    game.events = [ev(1, 1, 'dawn-announcement', '主持人确认并公布昨夜结果', '昨夜平安夜')];
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(React.createElement(HighlightList, { game })); });
    const texts = renderer.root.findAllByType(Text).map(node => String(node.props.children));
    expect(texts).toContain('本局高光');
    expect(texts).toContain('平安夜');
    act(() => renderer.unmount());
  });

  it('renders nothing when there are no highlights', () => {
    const game = fixture();
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(React.createElement(HighlightList, { game })); });
    expect(renderer.root.findAllByType(Text)).toHaveLength(0);
    act(() => renderer.unmount());
  });
});
