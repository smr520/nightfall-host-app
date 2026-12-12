import { useTheme, themedStyles } from '../appearance';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MotionPressable } from '../motion';
import { Crest } from '../Crest';
import { roundLayout } from './roundLayout';
import { spacing } from '../../theme';
import { alive, nightIdentitySeats } from '../../game/engine';
import { ROLES } from '../../game/roles';
import { ROLE_REFERENCE } from '../../game/role-reference';
import type { Game, Player } from '../../game/types';
import { Button, Chip, Divider, PageHeader, SectionRule, SeatGrid, Stat, Sheet, SwitchRow } from '../kit';
import { causeLabel } from '../labels';
import { useResponsive } from '../responsive';
import { Icon } from '../Icon';

export function SeatsPage({ game, showRoles, onToggleRoles }: { game: Game; showRoles: boolean; onToggleRoles: (value: boolean) => void }) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const [openSeat, setOpenSeat] = useState<number | null>(null);
  const [round, setRound] = useState(false);
  const player = openSeat === null ? null : game.players.find(item => item.seat === openSeat) ?? null;
  const dead = game.players.filter(item => !item.alive);
  const identityConfirmed = game.identityConfirmed ?? [];
  const identityMode = game.rules.flow?.identityCheck;
  const progressiveIdentity = identityMode === 'during-night'
    || identityMode === 'at-nightfall' && identityConfirmed.length >= game.players.length;
  const identityTotal = progressiveIdentity
    ? identityMode === 'at-nightfall' ? game.players.length : nightIdentitySeats(game).length
    : 0;
  const identityUnit = identityMode === 'at-nightfall' ? '个已确认座位' : '个夜间行动座位';
  const responsive = useResponsive();
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: responsive.gutter, width: '100%', maxWidth: responsive.maxContentWidth, alignSelf: 'center' }]} showsVerticalScrollIndicator={false}>
      <PageHeader title="座位" note={`${game.players.length} 个座位 · 点选查看本局状态`} />
      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <Stat label="在场" value={`${alive(game).length}`} />
          <Stat label="出局" value={`${dead.length}`} tone="danger" />
          <Stat label="警长" value={game.sheriff ? `${game.sheriff} 号` : '未定'} tone="gold" />
          <Stat label="翻牌" value={`${game.players.filter(item => item.exposed).length}`} />
        </View>
      </View>

      <View style={styles.visibility}>
        <SwitchRow label="显示身份" hint={showRoles ? '座位上直接标出身份' : '默认隐藏，点座位单独查看'} value={showRoles} onChange={onToggleRoles} />
      </View>

      <Button title={round ? '切换到座位网格' : '切换到圆桌'} variant="secondary" onPress={() => setRound(!round)} />
      {round ? <RoundTable game={game} showRoles={showRoles} onSeat={setOpenSeat} /> : null}
      {progressiveIdentity ? <View style={styles.identityRecord}>
        <View style={styles.identityRecordHead}>
          <Text style={type.headline}>夜间行动身份记录</Text>
          <Text accessibilityLabel={`身份记录 ${identityConfirmed.length} / ${identityTotal} ${identityUnit}`} style={type.caption}>{identityConfirmed.length} / {identityTotal} {identityUnit}</Text>
        </View>
        <Text style={type.footnote}>这不是开局确认步骤。夜间轮到某角色时，主持人先点选实际睁眼的座位，确认后才执行技能；确认后的座位会立即追加到这里。</Text>
        <Text selectable style={styles.identityProgress}>{identityConfirmed.length ? identityConfirmed.map(seat => `${seat} 号`).join('、') : '尚未记录；轮到第一个夜间角色行动时开始逐步确认。'}</Text>
      </View> : null}

      {!round ? <View style={styles.seats}>
        <SectionRule>在场座位</SectionRule>
        <SeatGrid filter={p => p.alive} game={game} selected={openSeat} onSelect={seat => setOpenSeat(seat)} showRoles={showRoles} tapDead />
        {dead.length > 0 ? <>
          <SectionRule>出局座位</SectionRule>
          <SeatGrid filter={p => !p.alive} game={game} selected={openSeat} onSelect={setOpenSeat} showRoles={showRoles} tapDead />
        </> : null}
        <View style={styles.privateHint}><Icon name="shield" size={15} color={colors.textTertiary} /><Text style={styles.hint}>点座位查看身份与出局原因，仅主持人可见。</Text></View>
      </View> : null}

      {!round ? <View style={styles.legendRow}>
        <Text style={styles.legendText}>警 · 警长</Text>
        <Text style={styles.legendText}>痴 · 翻牌白痴</Text>
        <Text style={styles.legendText}>划线 · 已出局</Text>
      </View> : null}

      <Sheet visible={!!player} onClose={() => setOpenSeat(null)} title={player ? `${player.seat} 号座位` : ''} subtitle="仅主持人可见" footer={<Button title="关闭" variant="secondary" onPress={() => setOpenSeat(null)} />}>
        {player ? <PlayerDetail game={game} player={player} /> : null}
      </Sheet>
    </ScrollView>
  );
}

function RoundTable({ game, showRoles, onSeat }: { game: Game; showRoles: boolean; onSeat: (seat: number) => void }) {
  const { colors, type } = useTheme();
  const [width, setWidth] = useState(0);
  const [offset, setOffset] = useState(0);
  const { fontScale } = useWindowDimensions();
  const count = game.players.length;
  const { button, diameter, radius: r, positions } = roundLayout(count, width, fontScale, offset);
  return <View style={{ gap: 12, width: '100%', maxWidth: 440, alignSelf: 'center' }} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    <Text style={type.footnote}>顺时针座次 · 点座号查看详情{width && diameter > width ? ' · 左右滑动查看全桌' : ''}</Text>
    <ScrollView horizontal>
      <View style={{ width: diameter, height: diameter, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: r * 2, height: r * 2, borderRadius: r, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.bgSoft }} />
        <Crest size={64} />
        <Text style={type.footnote}>{game.players.filter(p => p.alive).length} 人在场</Text>
        {game.players.map((p, i) => {
          const state = !p.alive ? '出局' : game.sheriff === p.seat ? '警长' : '在场';
          const label = showRoles ? ROLES[p.role].short : state;
          return <MotionPressable key={p.seat} accessibilityRole="button" accessibilityLabel={`圆桌 ${p.seat} 号，${p.name}，${state}${showRoles ? `，${ROLES[p.role].name}` : ''}`} onPress={() => onSeat(p.seat)}
            style={{ position: 'absolute', ...positions[i], width: button, height: button, borderRadius: button / 2, backgroundColor: p.alive ? colors.accentDim : colors.dangerDim, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[type.headline, !p.alive && { textDecorationLine: 'line-through', color: colors.danger }]}>{String(p.seat).padStart(2, '0')}</Text>
            <Text numberOfLines={1} style={type.caption}>{label}</Text>
          </MotionPressable>;
        })}
      </View>
    </ScrollView>
    <View style={{ flexDirection: 'row', gap: 8 }}>{[-1, 1].map(delta => <Button key={delta} style={{ flex: 1 }} title={delta < 0 ? '向左转一座' : '向右转一座'} variant="secondary" onPress={() => setOffset((offset + delta + count) % count)} />)}</View>
  </View>;
}

function PlayerDetail({ game, player }: { game: Game; player: Player }) {
  const { type } = useTheme();
  const styles = useStyles();
  const role = ROLES[player.role];
  const camp = ROLE_REFERENCE[player.role].camp ?? role.camp;
  return (
    <>
      <View style={styles.detailHead}>
        <View style={styles.flex}>
          <Text style={type.title2}>{player.name === '未命名玩家' ? `${player.seat} 号玩家` : player.name}</Text>
          <Text style={type.footnote}>{player.alive ? '存活' : `第 ${player.death?.day ?? game.day} 天出局 · ${causeLabel(player.death?.cause)}`}</Text>
        </View>
        <Chip tone={camp === 'wolf' ? 'wolf' : camp === 'third' ? 'neutral' : 'success'}>{camp === 'wolf' ? '狼人阵营' : camp === 'third' ? '第三方阵营' : '好人阵营'}</Chip>
      </View>
      <Divider />
      <View style={styles.detailRow}><Text style={type.caption}>身份</Text><Text style={styles.detailValue}>{role.name}</Text></View>
      <Text style={type.footnote}>{role.tagline}</Text>
      {role.night ? <Text style={type.footnote}>夜间行动：{role.night.targetLabel}</Text> : <Text style={type.footnote}>没有夜间行动。</Text>}
      <View style={styles.detailRow}><Text style={type.caption}>状态</Text><Text style={styles.detailValue}>{player.alive ? '在场' : '已出局'}{player.exposed ? ' · 已翻牌' : ''}{game.sheriff === player.seat ? ' · 警长' : ''}</Text></View>
    </>
  );
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.huge, gap: spacing.xl },
  flex: { flex: 1, minWidth: 0 },
  summary: { paddingVertical: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  visibility: { paddingBottom: spacing.xs },
  identityRecord: { gap: spacing.sm, padding: spacing.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, borderRadius: 8, backgroundColor: colors.surfaceAlt },
  identityRecordHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  identityProgress: { ...type.body, color: colors.text },
  seats: { gap: spacing.md },
  privateHint: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  hint: { ...type.footnote, fontSize: 12, flex: 1 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.lineSoft },
  legendText: { ...type.caption, fontWeight: '400', fontSize: 11 },
  detailHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: spacing.md },
  detailRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  detailValue: { ...type.body, flexShrink: 1, fontWeight: '600' },
}));
