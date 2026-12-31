import { useTheme, themedStyles } from '../appearance';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../alert';
import { tally } from '../../game/engine';
import type { Action, Game } from '../../game/types';
import { tableRules } from '../../game/table-rules';
import type { SpeechClock } from '../../hooks/useSpeechClock';
import { radius, spacing } from '../../theme';
import { Button, Card, Chip, Divider, SeatGrid, SectionRule, Segmented } from '../kit';
import { SpeechTimer } from './SpeechTimer';

import { useValueCue } from '../motion';
import { Icon } from '../Icon';

function RecordedMark({ recorded, active }: { recorded: boolean; active: boolean }) {
  const { colors } = useTheme();
  const cue = useValueCue(Number(recorded), recorded);
  return recorded ? <Animated.View style={cue}><Icon name="check" size={16} color={active ? colors.onAccent : colors.accent} /></Animated.View> : null;
}

export type VoteEntryDraft = {
  voteMode: 'individual' | 'group';
  batchVoters: number[];
  pkSpeaking: boolean;
};

type Props = {
  game: Game;
  draft: VoteEntryDraft & { voter: number | null; selected: number | null };
  activeVoter: number | null;
  showRoles: boolean;
  speechClock: SpeechClock;
  patch: (next: Partial<VoteEntryDraft & { voter: number | null; selected: number | null }>) => void;
  doAction: (action: Action) => void;
};

export function VotePanel({ game, draft, activeVoter, showRoles, speechClock, patch, doAction }: Props) {
  const { type } = useTheme();
  const styles = useStyles();
  const vote = game.vote;
  const countCue = useValueCue(vote ? Object.keys(vote.ballots).length : 0);
  if (!vote) return null;
  if (vote.kind === 'exile' && tableRules(game.rules).exileRecord === 'quick') return <Card style={styles.panel}>
    <View style={styles.heading}>
      <Text style={type.headline}>快速放逐记录</Text>
      <Text style={type.caption}>不逐人录票</Text>
    </View>
    <Text style={type.footnote}>直接点选本轮被票出的座位。确认后会正常处理白痴翻牌、遗言、出局技能、警徽和胜负；本轮无人出局请使用底部单独按钮。</Text>
    <Text style={type.callout}>谁被票出？</Text>
    <SeatGrid
      game={game}
      selected={draft.selected}
      onSelect={seat => patch({ selected: draft.selected === seat ? null : seat })}
      showRoles={showRoles}
      filter={player => vote.candidates.includes(player.seat)}
    />
    <Text style={type.footnote}>快速模式不计算票型、平票或 PK；需要核对票型时，请在赛前改为“逐人计票”。</Text>
  </Card>;
  const unrecorded = vote.voters.filter(seat => vote.ballots[seat] === undefined);
  const selectedVoter = draft.voter !== null && vote.voters.includes(draft.voter) ? draft.voter : null;
  const editing = selectedVoter !== null && vote.ballots[selectedVoter] !== undefined;
  const allowExileSelfVote = vote.kind !== 'exile' || tableRules(game.rules).exileSelfVote;
  const legacySelfVote = vote.kind === 'exile'
    && !allowExileSelfVote
    && activeVoter !== null
    && vote.ballots[activeVoter] === activeVoter;
  const remainingAbstain = () => Alert.alert('其余玩家全部弃票？', `将 ${unrecorded.map(seat => `${seat} 号`).join('、')} 记录为弃票。已经录入的票保持原结果。`, [
    { text: '继续录票', style: 'cancel' },
    { text: '确认其余弃票', onPress: () => doAction({ type: 'ballots', voters: unrecorded, target: null }) },
  ]);
  return <Card style={styles.panel}>
    <View style={styles.heading}><Text style={type.headline}>{vote.kind === 'sheriff' ? '警长投票' : '放逐投票'} · 第 {vote.round} 轮</Text><Text style={type.caption}>{vote.voters.length} 人投票</Text></View>
    {draft.pkSpeaking ? <>
      <Text style={type.footnote}>先请平票候选人发言，再使用底部按钮开始 PK 投票。发言顺序按本桌约定选择。</Text>
      <SpeechTimer game={game} clock={speechClock} eligibleSeats={vote.candidates} label="PK 发言" />
    </> : <>
      {vote.round > 1 ? <Button title="PK 发言计时" variant="ghost" small onPress={() => patch({ pkSpeaking: true })} /> : null}
      <Animated.View style={[styles.heading, countCue]}>
        <Text accessibilityLabel={`已录 ${vote.voters.length - unrecorded.length} 票，共 ${vote.voters.length} 票`} style={styles.tallyLine}>已录 <Text style={styles.tallyNumber}>{vote.voters.length - unrecorded.length}</Text> / {vote.voters.length} 票</Text>
        {unrecorded.length ? <Button title={`其余 ${unrecorded.length} 人全部弃票`} small variant="secondary" onPress={remainingAbstain} /> : <Chip tone="success">已全部记录</Chip>}
      </Animated.View>
      <SectionRule>登记方式</SectionRule>
      <Segmented options={[{ label: '逐人录票', value: 'individual' }, { label: '按得票人录票', value: 'group' }]} value={draft.voteMode} onChange={voteMode => patch({ voteMode, selected: null, voter: null, batchVoters: [] })} />
      {draft.voteMode === 'individual' ? <>
        <Text accessibilityRole="header" style={[type.title, styles.voteHeadline]}>{activeVoter === null ? '核对票型' : `请 ${activeVoter} 号玩家投票`}</Text>
        <Text style={type.footnote}>{legacySelfVote ? `原票是 ${activeVoter} 号投给自己；当前桌规禁止自投，请重新选择目标或改为弃票。` : editing ? `正在修改 ${selectedVoter} 号投票，确认后覆盖原票。` : activeVoter !== null ? `请选择 ${activeVoter} 号投给谁。已录的票也可以点开修改。` : '全部录齐；计票前仍可点选投票人改票。'}</Text>
        <SeatGrid game={game} selected={draft.selected} onSelect={seat => patch({ selected: draft.selected === seat ? null : seat })} showRoles={showRoles} filter={player => vote.candidates.includes(player.seat)} muted={!allowExileSelfVote && activeVoter !== null ? [activeVoter] : []} mutedText="投票人" />
        {vote.kind === 'exile' && !allowExileSelfVote ? <Text style={type.footnote}>本桌禁止自投，当前投票人的座位已置灰，不能作为目标。</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.voters}>
          {vote.voters.map(seat => {
            const recorded = vote.ballots[seat] !== undefined;
            return <Pressable key={seat} accessibilityRole="button" accessibilityLabel={recorded ? `修改 ${seat} 号投票` : `待录 ${seat} 号`} accessibilityState={{ selected: activeVoter === seat }} onPress={() => {
              const recordedTarget = vote.ballots[seat] ?? null;
              const targetAllowed = allowExileSelfVote || vote.kind !== 'exile' || recordedTarget !== seat;
              patch({ voter: seat, selected: targetAllowed ? recordedTarget : null });
            }} style={[styles.voter, activeVoter === seat && styles.active, recorded && activeVoter !== seat && styles.recorded]}>
              <RecordedMark recorded={recorded} active={activeVoter === seat} />
              <Text style={[type.callout, activeVoter === seat && styles.activeText]}>{seat}号</Text>
              <Text style={[type.caption, activeVoter === seat && styles.activeText]}>{recorded ? vote.ballots[seat] === null ? '弃票 · 可改' : `→${vote.ballots[seat]} · 可改` : '待录'}</Text>
            </Pressable>;
          })}
        </ScrollView>
        <Text style={type.caption}>点选投票人可改票</Text>
        {editing ? <Button title="取消改票" small variant="ghost" onPress={() => patch({ voter: null, selected: null })} /> : null}
      </> : <>
        <Text style={type.callout}>1. 选择得票人</Text>
        <SeatGrid game={game} selected={draft.selected} onSelect={seat => patch({
          selected: draft.selected === seat ? null : seat,
          ...(vote.kind === 'exile' && !allowExileSelfVote ? { batchVoters: draft.batchVoters.filter(voter => voter !== seat) } : {}),
        })} showRoles={showRoles} filter={player => vote.candidates.includes(player.seat)} />
        <Divider />
        <Text style={type.callout}>2. 选择投给他的玩家 · 已选 {draft.batchVoters.length} 人</Text>
        <View testID="batch-voter-grid"><SeatGrid game={game} selected={null} multi={draft.batchVoters} onSelect={seat => patch({ batchVoters: draft.batchVoters.includes(seat) ? draft.batchVoters.filter(item => item !== seat) : [...draft.batchVoters, seat].sort((a, b) => a - b) })} showRoles={showRoles} filter={player => vote.voters.includes(player.seat) && (allowExileSelfVote || draft.selected === null || player.seat !== draft.selected)} /></View>
        {vote.kind === 'exile' && !allowExileSelfVote ? <Text style={type.footnote}>本桌禁止自投，当前得票人不会出现在可选的投票人中。</Text> : null}
        <Text style={type.footnote}>按现场举手情况多选，再一次确认。已录玩家可重新选择，更新其原票；警长票权自动计算。</Text>
      </>}
    </>}
    <View style={styles.totals}>{tally(game).map(item => <Chip key={item.seat} tone={item.votes > 0 ? 'accent' : 'neutral'}>{item.seat} 号 {item.votes} 票</Chip>)}</View>
    <Text style={type.footnote}>待录 {unrecorded.length} 人{unrecorded.length ? '' : ' · 已全部记录'}</Text>
  </Card>;
}

const useStyles = themedStyles(({ colors }) => StyleSheet.create({ panel: { gap: spacing.md }, heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }, voteHeadline: { fontSize: 26, lineHeight: 34 }, tallyLine: { fontSize: 15, lineHeight: 21, color: colors.textSecondary, flex: 1 }, tallyNumber: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] }, voters: { gap: spacing.sm }, voter: { minWidth: 64, minHeight: 60, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, alignItems: 'center', justifyContent: 'center', gap: 2 }, active: { backgroundColor: colors.accent }, activeText: { color: colors.onAccent }, recorded: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, totals: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm } }));
