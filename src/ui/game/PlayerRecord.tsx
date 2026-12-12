import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { ROLES } from '../../game/roles';
import type { Game } from '../../game/types';
import { useTheme } from '../appearance';
import { Button, Card, Sheet } from '../kit';
import { reportIdentity } from './recapModel';

export function playerRecord(games: Game[], picks: Map<string, number>) {
  const stats = new Map<string, { wins: number; played: number }>();
  let wins = 0, played = 0, excluded = 0;
  for (const game of games) {
    const player = game.players.find(p => p.seat === picks.get(game.id));
    if (!player) continue;
    const role = reportIdentity(game, player);
    const camp = player.role === 'treasure-master' ? game.special?.treasure?.camp : ROLES[player.role].camp;
    if (!camp || game.stage !== 'ended' || !game.winner || game.winner === 'draw' || role === '待核对') { excluded++; continue; }
    const win = Number(game.winner === camp);
    wins += win;
    played++;
    const stat = stats.get(role) ?? { wins: 0, played: 0 };
    stats.set(role, { wins: stat.wins + win, played: stat.played + 1 });
  }
  return { stats, played, wins, excluded };
}

export function PlayerRecord({ games }: { games: Game[] }) {
  const { type } = useTheme();
  const [visible, setVisible] = useState(false);
  const [picks, setPicks] = useState(new Map<string, number>());
  const [expanded, setExpanded] = useState<string>();
  const { stats, played, wins, excluded } = playerRecord(games, picks);
  return <>
    <Button title="按座位统计个人战绩" variant="secondary" onPress={() => setVisible(true)} />
    <Sheet title="个人战绩" visible={visible} onClose={() => setVisible(false)} footer={<Button title="完成统计" onPress={() => setVisible(false)} />}>
      <Text style={type.body}>为同一位玩家逐局选择座位，不按姓名合并。选择仅在本次复盘页面保留。</Text>
      <Card style={{ gap: 8 }}>
        <Text style={type.headline}>{played ? `${played} 局 · ${wins} 胜 · 胜率 ${Math.round(100 * wins / played)}%` : '请选择有胜负的已核实座位'}</Text>
        {[...stats].map(([label, s]) => <Text style={type.callout} key={label}>{label} · {s.played} 局 {s.wins} 胜 · {Math.round(100 * s.wins / s.played)}%</Text>)}
        <Text style={type.footnote}>按初始阵营计算。仅确认狼队时只计入阵营。平局或待核对等未计入 {excluded} 局。</Text>
        {picks.size > 0 && <Button title="清空本次选择" variant="ghost" onPress={() => setPicks(new Map())} />}
      </Card>
      {games.map(g => <View key={g.id} style={{ gap: 8 }}>
        <Button variant="secondary" title={`${new Date(g.startedAt).toLocaleString('zh-CN')} · ${g.name} · ${picks.has(g.id) ? `${picks.get(g.id)} 号` : '选座'}`} onPress={() => setExpanded(expanded === g.id ? undefined : g.id)} />
        {expanded === g.id && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.players.map(p => {
          const active = picks.get(g.id) === p.seat;
          return <Button key={p.seat} small style={{ maxWidth: '100%' }} selected={active} variant={active ? 'primary' : 'ghost'} title={`${p.seat} 号 · ${p.name}`} onPress={() => {
            const next = new Map(picks);
            if (active) next.delete(g.id); else next.set(g.id, p.seat);
            setPicks(next);
          }} />;
        })}</View>}
      </View>)}
    </Sheet>
  </>;
}
