import React, { useState } from 'react';
import { Platform } from 'react-native';
import { winnerLabel } from '../../game/host-ui';
import { reportIdentity } from './recapModel';
import type { Game } from '../../game/types';
import { enamel, colors } from '../../theme';
import { Alert } from '../alert';
import { Button, InlineError } from '../kit';

function downloadReport(game: Game) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 540 + game.players.length * 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  const text = (value: string, x: number, y: number, width: number, size: number, ink: string) => {
    ctx.fillStyle = ink;
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.fillText(value, x, y, width);
  };
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = enamel.ink;
  ctx.fillRect(0, 0, canvas.width, 340);
  text('夜 幕   /   终 局 战 报', 72, 84, 600, 34, enamel.foil);
  text(winnerLabel(game.winner ?? 'draw'), 72, 188, 930, 78, enamel.pearl);
  text(`${game.board} · ${game.players.length} 人 · 第 ${game.day} 天`, 72, 278, 920, 38, enamel.pearl);
  text('座号', 76, 420, 140, 32, colors.textSecondary);
  text('公开身份', 270, 420, 460, 32, colors.textSecondary);
  text('终局状态', 810, 420, 200, 32, colors.textSecondary);
  game.players.forEach((p, index) => {
    const y = 514 + index * 96;
    ctx.fillStyle = colors.line;
    ctx.fillRect(72, y - 62, 936, 2);
    text(String(p.seat).padStart(2, '0'), 76, y, 136, 42, colors.accent);
    text(reportIdentity(game, p), 270, y, 510, 42, colors.text);
    text(p.alive ? '在场' : '出局', 810, y, 190, 38, p.alive ? colors.success : colors.textSecondary);
  });
  const link = document.createElement('a');
  link.download = `nightfall-${game.startedAt}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function ReportImage({ game }: { game: Game }) {
  const [failed, setFailed] = useState(false);
  if (Platform.OS !== 'web' || game.stage !== 'ended') return null;
  const save = () => Alert.alert('保存含身份的战报？', '图片列出所有座号、身份和终局状态，不含姓名和主持手记。请在游戏结束后分享。', [
    { text: '取消', style: 'cancel' },
    { text: '保存图片', onPress: () => {
      try { downloadReport(game); setFailed(false); } catch { setFailed(true); }
    } },
  ]);
  return <><Button title="保存战报长图" variant="secondary" onPress={save} />
    {failed ? <InlineError>图片生成失败，请重试或使用文字复盘。</InlineError> : null}</>;
}
