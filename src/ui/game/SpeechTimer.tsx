import { useTheme, themedStyles } from '../appearance';
import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { Game } from '../../game/types';
import { radius, spacing } from '../../theme';
import { Button, SectionRule } from '../kit';
import { Icon } from '../Icon';
import { MotionPressable, useClockBreath } from '../motion';
import type { SpeechClock } from '../../hooks/useSpeechClock';
import { ShowClock } from './PublicClock';
import { useTimerVoice, voiceCueAvailable } from './voiceCue';

export function SpeechTimer({ game, clock, eligibleSeats, label, autoSelectSingle = false }: { game: Game; clock: SpeechClock; eligibleSeats?: readonly number[]; label?: string; autoSelectSingle?: boolean }) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const { speaker, remaining, running, select, direction } = clock;
  const show = React.useContext(ShowClock);
  const breath = useClockBreath(running && remaining > 0 && remaining <= 10);
  const [voiceOn, setVoiceOn] = useState(false);
  useTimerVoice(remaining, running, voiceOn);
  const players = game.players.filter(player => eligibleSeats ? eligibleSeats.includes(player.seat) : player.alive);
  const seats = players.map(player => player.seat).sort((a, b) => (a - b) * direction);
  const eligible = speaker !== null && seats.includes(speaker);
  const singleSeat = seats.length === 1 ? seats[0] : null;
  useEffect(() => {
    if (speaker !== null && !eligible) select(null);
  }, [speaker, eligible, select]);
  useEffect(() => {
    if (autoSelectSingle && speaker === null && singleSeat !== null) select(singleSeat);
  }, [autoSelectSingle, singleSeat, select, speaker]);
  const title = eligible ? label ? `${speaker} 号 · ${label}` : `${speaker} 号发言` : label ?? '发言计时';
  const timeLabel = running ? '计时中' : remaining === 0 ? '时间到' : eligible ? '已暂停' : '请先点选发言人';
  const nextSeat = eligible && seats.length > 1 && speaker !== null ? seats[(seats.indexOf(speaker) + 1) % seats.length] : null;
  const total = clock.total || remaining || 1;
  const progress = Math.min(1, Math.max(0, remaining / total));
  const ringLength = 2 * Math.PI * 84;
  return <View style={styles.root}>
    <SectionRule>发言计时台</SectionRule>
    {show && <Button title="全屏计时" disabled={!eligible} variant="secondary" onPress={() => show(seats)} />}
    {voiceCueAvailable && <Button title={voiceOn ? '到点语音提醒：开' : '到点语音提醒'} small variant={voiceOn ? 'secondary' : 'ghost'} selected={voiceOn} onPress={() => setVoiceOn(value => !value)} />}
    <View style={styles.head}><Text style={[type.title, styles.flex]}>{title}</Text><Icon name="clock" size={18} color={colors.textTertiary} /></View>
    <View style={styles.clockWrap}>
      <Svg width={196} height={196} style={styles.ring}>
        <Circle cx={98} cy={98} r={84} stroke={colors.surface} strokeWidth={12} fill="none" />
        <Circle cx={98} cy={98} r={84} stroke={remaining === 0 ? colors.danger : colors.accent} strokeWidth={12} fill="none" strokeDasharray={`${ringLength}`} strokeDashoffset={`${ringLength * (1 - progress)}`} strokeLinecap="round" transform="rotate(-90 98 98)" />
      </Svg>
      <View style={styles.clockCenter}>
        <Animated.Text accessibilityLabel="发言剩余时间" style={[breath, styles.time, remaining === 0 && styles.expired]}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</Animated.Text>
        <View style={styles.clockStatus}><View style={[styles.statusDot, running && styles.statusDotRunning, remaining === 0 && styles.statusDotExpired]} /><Text style={[styles.statusText, remaining === 0 && styles.expired]}>{timeLabel}</Text></View>
      </View>
    </View>
    <Text accessibilityLabel="下一位发言人" style={[styles.nextText, nextSeat === null && styles.nextTextIdle]}>{nextSeat === null ? (eligible ? '本轮只有这一位发言人' : '点选座位开始计时') : `下一位：${nextSeat} 号`}</Text>
    <View style={styles.seatHead}><Text style={styles.seatLabel}>发言座位</Text><Pressable accessibilityRole="button" accessibilityLabel={direction === 1 ? '发言方向：顺号' : '发言方向：逆号'} onPress={clock.toggleDirection} style={styles.directionButton}><Text style={styles.directionText}>{direction === 1 ? '发言方向：顺号' : '发言方向：逆号'}</Text><Icon name="redo" size={14} color={colors.textSecondary} /></Pressable></View>
    <View style={styles.seats}>{players.map(player => {
      const done = clock.spoken?.includes(player.seat) ?? false;
      return <MotionPressable key={player.seat} accessibilityRole="button" accessibilityLabel={`发言人 ${player.seat} 号`} accessibilityState={{ selected: speaker === player.seat, checked: done }} onPress={() => select(player.seat)} style={[styles.seat, speaker === player.seat && styles.selected, done && speaker !== player.seat && styles.spoken]}>
        <Text style={[styles.seatNumber, speaker === player.seat && styles.selectedText, done && speaker !== player.seat && styles.spokenText]}>{String(player.seat).padStart(2, '0')}</Text>
        {done && speaker !== player.seat ? <View style={styles.spokenMark}><Icon name="check" size={11} color={colors.onAccent} /></View> : null}
      </MotionPressable>;
    })}</View>
    <View style={styles.actions}>
      <Button title={running ? '暂停计时' : remaining === 0 ? '重新计时' : '开始计时'} small disabled={!eligible} onPress={clock.toggle} style={styles.flex} />
      <Button title="下一位发言" small variant="secondary" disabled={!eligible || seats.length < 2} onPress={() => select(seats[(seats.indexOf(speaker!) + 1) % seats.length])} style={styles.flex} />
      <MotionPressable accessibilityRole="button" accessibilityLabel="重置计时" onPress={clock.reset} style={styles.resetButton}><Icon name="undo" size={20} color={colors.textSecondary} /></MotionPressable>
    </View>
  </View>;
}
const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  root: { gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  clockFace: { alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.lg, backgroundColor: colors.accentDim, borderLeftWidth: 4, borderColor: colors.accent, borderRadius: radius.sm },
  clockWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm },
  ring: { position: 'absolute' },
  clockCenter: { alignItems: 'center', justifyContent: 'center', gap: 4, width: 196, height: 196 },
  spoken: { backgroundColor: colors.successDim, borderColor: colors.successDim, opacity: 0.9 },
  spokenText: { color: colors.success },
  spokenMark: { position: 'absolute', top: 3, right: 3, width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.success },
  time: { ...type.numeric, fontSize: 52, lineHeight: 64, fontWeight: '500', letterSpacing: -1.5 },
  clockStatus: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.textTertiary },
  statusDotRunning: { backgroundColor: colors.success },
  statusDotExpired: { backgroundColor: colors.danger },
  statusText: { ...type.caption, fontWeight: '400' },
  expired: { color: colors.danger },
  nextText: { ...type.callout, color: colors.accent, fontWeight: '600' },
  nextTextIdle: { color: colors.textTertiary, fontWeight: '400' },
  seatHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  seatLabel: { ...type.caption, color: colors.textSecondary },
  directionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, minHeight: 48 },
  directionText: { ...type.footnote, fontSize: 12 },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seat: { minWidth: 48, minHeight: 48, paddingHorizontal: spacing.sm, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, justifyContent: 'center', alignItems: 'center' },
  seatNumber: { ...type.numeric, fontSize: 16, fontWeight: '500' },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  selectedText: { color: colors.onAccent },
  actions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  resetButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, minWidth: 0 },
}));
