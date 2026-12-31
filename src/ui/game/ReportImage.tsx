import { useState } from 'react';
import { Platform, Text } from 'react-native';
import { useTheme } from '../appearance';
import { androidTools } from './nightfallTools';
import { winnerLabel } from '../../game/host-ui';
import { reportIdentity } from './recapModel';
import { gameHighlights } from '../../game/highlights';
import type { Game } from '../../game/types';
import { enamel, colors } from '../../theme';
import { Alert } from '../alert';
import { Button, InlineError } from '../kit';

type Item = { x: number; y: number; width: number; ink: string } & ({ text: string; size: number } | { height: number });

export function reportLayout(game: Game) {
  if (game.stage !== 'ended') throw new Error('对局尚未结束');
  const highlights = gameHighlights(game).slice(0, 3);
  const shift = highlights.length ? 72 + 62 * highlights.length : 0;
  const height = 540 + shift + game.players.length * 96;
  const items: Item[] = [];
  const text = (value: string, x: number, y: number, width: number, size: number, ink: string) => {
    items.push({ text: value, x, y, width, size, ink });
  };
  items.push({ x: 0, y: 0, width: 1080, height, ink: colors.bg });
  items.push({ x: 0, y: 0, width: 1080, height: 340, ink: enamel.ink });
  text('夜 幕   /   终 局 战 报', 72, 84, 600, 34, enamel.foil);
  text(winnerLabel(game.winner ?? 'draw'), 72, 188, 930, 78, enamel.pearl);
  text(`${game.board} · ${game.players.length} 人 · 第 ${game.day} 天`, 72, 278, 920, 38, enamel.pearl);
  if (highlights.length) {
    const toneInk: Record<string, string> = { good: colors.success, wolf: colors.wolf, gold: colors.gold, plain: colors.textSecondary };
    text('本 局 高 光', 72, 400, 600, 32, colors.accentStrong);
    highlights.forEach((item, index) => {
      const y = 460 + index * 62;
      text(`· ${item.label}`, 76, y, 280, 34, toneInk[item.tone]);
      text(item.detail.length > 18 ? `${item.detail.slice(0, 18)}…` : item.detail, 360, y, 640, 34, colors.text);
    });
  }
  text('座号', 76, 420 + shift, 140, 32, colors.textSecondary);
  text('公开身份', 270, 420 + shift, 460, 32, colors.textSecondary);
  text('终局状态', 810, 420 + shift, 200, 32, colors.textSecondary);
  game.players.forEach((p, index) => {
    const y = 514 + shift + index * 96;
    items.push({ x: 72, y: y - 62, width: 936, height: 2, ink: colors.line });
    text(String(p.seat).padStart(2, '0'), 76, y, 136, 42, colors.accent);
    text(reportIdentity(game, p), 270, y, 510, 42, colors.text);
    text(p.alive ? '在场' : '出局', 810, y, 190, 38, p.alive ? colors.success : colors.textSecondary);
  });
  return { height, items };
}

async function downloadReport(game: Game) {
  const layout = reportLayout(game);
  if (androidTools) return androidTools.saveReport(JSON.stringify(layout));
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  for (const item of layout.items) {
    ctx.fillStyle = item.ink;
    if ('text' in item) {
      ctx.font = `600 ${item.size}px system-ui, sans-serif`;
      ctx.fillText(item.text, item.x, item.y, item.width);
    } else ctx.fillRect(item.x, item.y, item.width, item.height);
  }
  const link = document.createElement('a');
  link.download = `nightfall-${game.startedAt}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}

export function ReportImage({ game }: { game: Game }) {
  const { type } = useTheme();
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed' | 'saved'>('idle');
  if ((!androidTools && Platform.OS !== 'web') || game.stage !== 'ended') return null;
  const save = () => Alert.alert('保存含身份的战报？', '图片列出所有座号、身份和终局状态，不含姓名和主持手记。请在游戏结束后分享。', [
    { text: '取消', style: 'cancel' },
    { text: '保存图片', onPress: () => {
      setStatus('saving');
      void downloadReport(game).then(saved => setStatus(saved ? 'saved' : 'idle'), () => setStatus('failed'));
    } },
  ]);
  return <><Button title={status === 'saving' ? '正在保存…' : '保存战报长图'} disabled={status === 'saving'} variant="secondary" onPress={save} />
    {status === 'saved' && androidTools ? <Text accessibilityLiveRegion="polite" style={type.footnote}>战报已保存到所选位置。</Text> : null}
    {status === 'failed' ? <InlineError>图片生成失败，请重试或使用文字复盘。</InlineError> : null}</>;
}
