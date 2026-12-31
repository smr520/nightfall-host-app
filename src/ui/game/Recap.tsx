import { useState } from 'react';
import { Text, View } from 'react-native';
import type { Game } from '../../game/types';
import { winnerLabel } from '../../game/host-ui';
import { useTheme } from '../appearance';
import { Button, Card, SectionRule, Segmented } from '../kit';
import { stageInfo } from '../labels';
import { Crest } from '../Crest';
import { Moonridge } from '../Moonridge';
import { campChanges, groupsFor, voteRounds } from './recapModel';
import { Timeline } from './LogPage';
import { ReportImage } from './ReportImage';
import { HighlightList } from './Highlights';

export function Result({ game }: { game: Game }) {
  const { colors, type } = useTheme();
  const minutes = game.endedAt && game.endedAt >= game.startedAt ? Math.floor((game.endedAt - game.startedAt) / 60000) : null;
  const wolf = game.winner === 'wolf';
  const ink = wolf ? colors.wolf : colors.accent;
  return <View style={{ gap: 12 }}>
    <View style={{ alignItems: 'center', gap: 8, padding: 16, borderRadius: 20, backgroundColor: wolf ? colors.wolfDim : colors.accentDim }}>
      <Moonridge tone={game.winner === 'draw' ? 'night' : game.winner} height={112} />
      <Crest mark={wolf ? 'wolf' : game.winner === 'good' ? 'sun' : game.winner === 'third' ? 'star' : 'balance'} tint={ink} size={48} />
      <Text accessibilityRole="header" style={[type.title, { color: ink }]}>{game.winner ? winnerLabel(game.winner) : '本局结束'}</Text>
      <Text style={type.footnote}>{game.board} · {game.players.length} 人 · 第 {game.day} 天{minutes === null ? '' : minutes ? ` · ${minutes} 分钟` : ' · 不足 1 分钟'}</Text>
    </View>
    {groupsFor(game).map(([group, seats]) => <View key={group} style={{ flexDirection: 'row', gap: 12 }}>
      <Text style={[type.footnote, { width: 88 }]}>{group}</Text>
      <Text style={[type.callout, { flex: 1, color: group === '狼人' ? colors.wolf : colors.text }]}>{seats.map(n => String(n).padStart(2, '0')).join('   ')}</Text>
    </View>)}
    {game.rules.flow?.identityCheck === 'during-night' ? <Text style={type.footnote}>按夜间确认记录分组。集体睁眼只确认阵营，未核对的预排身份不写入长图。</Text> : null}
    {game.special?.heir?.kind === 'villager' ? <Text style={type.callout}>白泽传承 · {game.special.heir.seat} 号由平民变为神民双身份</Text> : null}
    <HighlightList game={game} />
    <ReportImage game={game} />
  </View>;
}

export function Recap({ game }: { game: Game }) {
  const { colors, type } = useTheme();
  const [mode, setMode] = useState<'day' | 'vote' | 'step'>('day');
  const [index, setIndex] = useState(0);
  const days = Array.from(new Set(game.events.map(e => e.day)));
  const [day, setDay] = useState(days[0]);
  const event = game.events[index];
  const rounds = mode === 'vote' ? voteRounds(game.events) : [];
  if (!event) return <Text style={type.footnote}>这局没有留下行动记录。</Text>;
  return <View style={{ gap: 12 }}>
    <SectionRule>对局复盘</SectionRule>
    <Segmented value={mode} onChange={setMode} options={[{ label: '时间线', value: 'day' }, { label: '票型', value: 'vote' }, { label: '逐步回放', value: 'step' }]} />
    {mode === 'day' ? <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{days.map(n => <Button key={n} title={`第 ${n} 天`} small variant={n === day ? 'primary' : 'secondary'} selected={n === day} onPress={() => setDay(n)} />)}</View>
      <Card style={{ gap: 12 }}>
        <Text style={type.headline}>第 {day} 天出局 · 终局在场</Text>
        {campChanges(game, day).map(({ group, lost, remaining, total }) => <View key={group} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={[type.callout, { flex: 1 }]}>{group} · {lost.length ? `${lost.join('、')} 号出局` : '无出局记录'}</Text>
            <Text style={type.footnote}>{remaining} / {total} 人</Text>
          </View>
          <View style={{ height: 4, backgroundColor: colors.line }}><View style={{ height: 4, width: `${100 * remaining / total}%`, backgroundColor: group === '狼人' ? colors.wolf : colors.accent }} /></View>
        </View>)}
        <Text style={type.caption}>按终局保留的出局日期汇总。临时裁定与恢复在场请看下方记录。</Text>
      </Card>
      <Timeline game={game} day={day} />
    </> : null}
    {mode === 'step' ? <Card style={{ gap: 12 }}>
      <Text style={type.caption}>第 {event.day} 天 · {stageInfo(event.stage).short} · {index + 1} / {game.events.length}</Text>
      <Text style={type.headline} selectable>{event.text}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button style={{ flex: 1 }} title="上一条" variant="secondary" disabled={!index} onPress={() => setIndex(index - 1)} />
        <Button style={{ flex: 1 }} title="下一条" disabled={index + 1 === game.events.length} onPress={() => setIndex(index + 1)} />
      </View>
    </Card> : null}
    {mode === 'vote' ? rounds.length ? rounds.map(round => <Card key={round.id} style={{ gap: 8 }}>
      <Text style={type.headline}>{round.label}</Text>
      <Text style={type.caption}>投票人 → 选择 · 按最后一次改票显示</Text>
      {[...round.ballots].map(([to, from]) => <View key={to} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={type.body}>{from.join('、')} 号</Text>
          <View style={{ height: 4, borderRadius: 2, width: `${100 * from.length / game.players.length}%`, backgroundColor: colors.accent }} />
        </View>
        <Text style={type.headline}>→ {to ? `${to} 号` : '弃票'}</Text>
      </View>)}
      <Text style={type.footnote}>正式计票：{round.summary}</Text>
    </Card>) : <Text style={type.footnote}>没有已计票的逐人投票。快速放逐只在时间线显示结果。</Text> : null}
  </View>;
}
