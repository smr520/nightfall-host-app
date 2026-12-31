import { isWolf } from './roles';
import type { Game } from './types';

export type HighlightTone = 'good' | 'wolf' | 'gold' | 'plain';
export type Highlight = { label: string; detail: string; tone: HighlightTone };

const dayLabel = (days: number[]) => days.map(day => `第 ${day} 天`).join('、');

/**
 * 结算页的“本局高光”：只从已经发生的事件里摘取，不做推断。
 * 每条都能在时间线里找到原文；没有命中就返回空数组。
 */
export function gameHighlights(game: Game): Highlight[] {
  const items: Highlight[] = [];
  const events = game.events;
  const wolfSeat = (seat: number) => {
    const player = game.players.find(item => item.seat === seat);
    return !!player && isWolf(player.role) ? '（狼人）' : '';
  };

  const peacefulDays = [...new Set(events.filter(event => event.publicText === '昨夜平安夜').map(event => event.day))];
  if (peacefulDays.length) items.push({ label: '平安夜', detail: `${dayLabel(peacefulDays)}夜里无人出局`, tone: 'good' });

  const seerHits: { day: number; seat: number }[] = [];
  for (const event of events) {
    const hit = /^预言家查验 (\d+) 号：狼人$/.exec(event.text);
    if (hit) seerHits.push({ day: event.day, seat: Number(hit[1]) });
  }
  if (seerHits.length) {
    items.push({ label: '预言家查杀', detail: seerHits.map(hit => `第 ${hit.day} 天验出 ${hit.seat} 号`).join('，'), tone: 'good' });
  }

  const saveDays = events.filter(event => /^女巫：使用解药/.test(event.text)).map(event => event.day);
  if (saveDays.length) items.push({ label: '女巫解药', detail: `${dayLabel(saveDays)}夜里使用解药`, tone: 'good' });

  const poisonHits: { day: number; seat: number }[] = [];
  for (const event of events) {
    const hit = /^女巫：.*毒 (\d+) 号/.exec(event.text);
    if (hit) poisonHits.push({ day: event.day, seat: Number(hit[1]) });
  }
  if (poisonHits.length) {
    items.push({ label: '女巫毒药', detail: poisonHits.map(hit => `第 ${hit.day} 天毒 ${hit.seat} 号${wolfSeat(hit.seat)}`).join('，'), tone: 'good' });
  }

  const guardHits: number[] = [];
  const guardByDay = new Map<number, number | null>();
  const knifeByDay = new Map<number, number | null>();
  for (const event of events) {
    const guard = /^守卫：守护 (\d+) 号$/.exec(event.text);
    if (guard) guardByDay.set(event.day, Number(guard[1]));
    const knife = /^狼人：刀 (\d+) 号$/.exec(event.text);
    if (knife) knifeByDay.set(event.day, Number(knife[1]));
  }
  for (const [day, guard] of guardByDay) {
    if (guard !== null && guard === knifeByDay.get(day)) guardHits.push(day);
  }
  if (guardHits.length) {
    const seats = guardHits.map(day => `${guardByDay.get(day)} 号`).join('、');
    items.push({ label: '守中刀口', detail: `${dayLabel(guardHits)}夜里守住 ${seats}`, tone: 'good' });
  }

  for (const event of events) {
    const take = /^(\d+) 号(.+?)带走 (\d+) 号$/.exec(event.text);
    if (take) {
      const name = take[2];
      items.push({ label: name.includes('猎人') ? '猎人开枪' : `${name}带人`, detail: `${take[1]} 号带走 ${take[3]} 号${wolfSeat(Number(take[3]))}`, tone: 'good' });
      continue;
    }
    const link = /^(\d+) 号狼美人出局，(\d+) 号随之出局$/.exec(event.text);
    if (link) items.push({ label: '狼美人殉情', detail: `${link[1]} 号带走 ${link[2]} 号${wolfSeat(Number(link[2]))}`, tone: 'wolf' });
    const idiot = /^(\d+) 号白痴翻牌免死/.exec(event.text);
    if (idiot) items.push({ label: '白痴翻牌免死', detail: `${idiot[1]} 号翻牌，失去投票权`, tone: 'good' });
  }

  for (const event of events) {
    const explode = /^(\d+) 号狼人自爆$/.exec(event.publicText ?? '');
    if (!explode) continue;
    items.push({ label: '狼人自爆', detail: `第 ${event.day} 天 ${explode[1]} 号自爆，白天结束`, tone: 'wolf' });
  }

  const pkDays = [...new Set(events.filter(event => /^平票 PK：/.test(event.publicText ?? '')).map(event => event.day))];
  if (pkDays.length) items.push({ label: '平票 PK', detail: `${dayLabel(pkDays)}出现平票，进入 PK`, tone: 'gold' });

  return items;
}