import { DAWN_CAUSES } from '../flow';
import type { ActionContext, ActionOf } from '../action-context';
import type { Game } from '../types';

/** 天亮结算：确认昨夜结果、主持人复核名单、公布结果与遗言。 */

export function applyDawn(ctx: ActionContext, g: Game) {
  ctx.requireStage(g, 'dawn');
  ctx.demand(!g.rules.flow?.manualDawn || !!g.night.manualDeaths, '请先确认昨夜出局名单，再继续天亮流程');
  const deaths = ctx.nightDeaths(g);
  const announcement = deaths.length ? `昨夜 ${deaths.map(d => `${d.seat} 号`).join('、')} 出局` : '昨夜平安夜';
  g.nightAnnouncement = announcement;
  const firstDaySheriff = g.day === 1 && g.rules.sheriff && !g.sheriffDone;
  const beforeAnnouncement = g.rules.sheriffTiming !== 'after-announcement';
  g.announcementReady = firstDaySheriff && beforeAnnouncement;
  if (g.announcementReady) {
    ctx.log(g, `昨夜结算待公布：${announcement}`);
    g.stage = 'sheriff-signup';
    return;
  }
  g.lastGuard = g.night.guard;
  deaths.forEach(d => ctx.kill(g, d.seat, d.cause));
  ctx.log(g, `${announcement}${ctx.privateDeathDetails(deaths)}`, announcement);
  ctx.log(g, '主持人确认并公布昨夜结果', announcement);
  g.resume = 'discussion';
  ctx.advance(g);
}

export function applySetDawnDeaths(ctx: ActionContext, g: Game, action: ActionOf<'set-dawn-deaths'>) {
  ctx.requireStage(g, 'dawn');
  ctx.demand(g.rules.flow?.manualDawn === true, '本局未开启天亮手动复核');
  ctx.demand(action.reason.trim().length >= 2, '请填写至少两个字的复核原因');
  const seats = action.deaths.map(death => death.seat);
  ctx.demand(new Set(seats).size === seats.length, '昨夜出局名单不能重复');
  action.deaths.forEach(death => {
    ctx.demand(g.players.some(p => p.seat === death.seat && p.alive), '出局名单只能包含当前存活的座位');
    ctx.demand((DAWN_CAUSES as readonly string[]).includes(death.cause), '昨夜出局原因无效');
  });
  g.night.manualDeaths = action.deaths.map(death => ({ ...death })).sort((a, b) => a.seat - b.seat);
  g.night.manualReason = action.reason.trim();
  ctx.log(g, `主持人复核昨夜名单：${seats.join('、') || '无人'}；原因：${g.night.manualReason}`, '昨夜名单已复核');
}

export function applyAnnounceDawn(ctx: ActionContext, g: Game) {
  ctx.requireStage(g, 'dawn-announcement');
  const deaths = ctx.nightDeaths(g);
  g.lastGuard = g.night.guard;
  deaths.forEach(d => ctx.kill(g, d.seat, d.cause));
  const announcement = typeof g.nightAnnouncement === 'string' ? g.nightAnnouncement : ctx.getNightAnnouncement(g);
  ctx.log(g, `${announcement}${ctx.privateDeathDetails(deaths)}`, announcement);
  ctx.log(g, '主持人确认并公布昨夜结果', announcement);
  g.announcementReady = false;
  g.resume = 'discussion';
  ctx.advance(g);
}

export function applyLastWords(ctx: ActionContext, g: Game, action: ActionOf<'last-words'>) {
  ctx.requireStage(g, 'last-words');
  const pending = g.pending[0];
  ctx.demand(pending?.kind === 'last-words', '当前没有待处理的遗言');
  g.pending.shift();
  const result = `${pending!.seat} 号${action.speak ? '发表遗言' : '放弃遗言'}`;
  ctx.log(g, result, result);
  ctx.advance(g);
}