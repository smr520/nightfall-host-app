import { useTheme, themedStyles } from './appearance';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { radius, spacing } from '../theme';
import { alive } from '../game/engine';
import { isCurrentGameActive, winnerLabel } from '../game/host-ui';
import type { Game, Session } from '../game/types';
import { Button, InlineError } from './kit';
import { Icon } from './Icon';
import { MotionPressable as Pressable } from './motion';
import { phaseLabel } from './labels';
import { hostingModeLabel, type HostingMode, type HostingProfile } from '../game/preferences';
import { setupSummary, type SetupMemory } from '../game/setup-memory';
import { tonightTally } from '../game/tonight';
import { useResponsive } from './responsive';

function shortDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}

export function HomeScreen({ session, history, hostingMode, selectedProfile, lastSetup, preferenceError, saving, saveError, lastSavedAt, onPersonalize, disabled, onNew, onRepeat, onPractice, onResume, onHistory, onUndo, onSwitchRole }: {
  onPractice?: () => void;
  session: Session | null;
  history: Game[];
  hostingMode: HostingMode;
  selectedProfile?: HostingProfile;
  lastSetup?: SetupMemory;
  preferenceError?: string;
  saving?: boolean;
  saveError?: string;
  lastSavedAt?: number;
  onPersonalize: () => void;
  disabled: boolean;
  onNew: () => void;
  onRepeat?: () => void;
  onResume: () => void;
  onHistory: (gameId?: string) => void;
  onUndo: () => void;
  onSwitchRole?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const current = session?.current ?? null;
  const active = current ? isCurrentGameActive(current.stage) : false;
  const customProfile = hostingMode === 'custom' ? selectedProfile : undefined;
  const responsive = useResponsive();
  const tally = tonightTally(history);
  const tallyLine = tally.total
    ? [`今晚已结束 ${tally.total} 场`, `好人 ${tally.good} 胜`, `狼人 ${tally.wolf} 胜`, ...(tally.other ? [`其他 ${tally.other}`] : [])].join(' · ')
    : '';
  const shownHistory = history.slice(0, responsive.isTablet ? 6 : 3);
  const canUndo = !!session?.undo.length;

  return <View style={styles.flex}>
    <View style={[styles.masthead, { paddingHorizontal: responsive.gutter, maxWidth: responsive.maxContentWidth, width: '100%', alignSelf: 'center' }]}>
      <View style={styles.brand}>
        <View style={styles.brandMark}><Icon name="moon" size={16} color={colors.gold} /></View>
        <Text style={styles.brandName}>夜幕</Text>
      </View>
      {onSwitchRole ? <Pressable accessibilityRole="button" accessibilityLabel="切换到玩家模式" onPress={onSwitchRole} style={({ pressed }) => [styles.roleSwitch, pressed && styles.pressed]}>
        <Icon name="users" size={16} color={colors.textSecondary} />
        <Text style={styles.roleSwitchText}>玩家模式</Text>
      </Pressable> : null}
    </View>

    <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { paddingHorizontal: responsive.gutter, maxWidth: responsive.maxContentWidth, width: '100%', alignSelf: 'center' }]} showsVerticalScrollIndicator={false}>
      <View style={styles.heading}>
        <View style={styles.flex}>
          <Text style={styles.folio}>现场桌册</Text>
          <Text accessibilityRole="header" style={styles.title}>主持台</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="查看全部复盘" onPress={() => onHistory()} style={({ pressed }) => [styles.historyButton, pressed && styles.pressed]}>
          <Text style={styles.historyButtonText}>全部复盘</Text>
          <Icon name="chevron-right" size={15} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View testID={responsive.isWideTablet ? 'home-dashboard' : undefined} style={responsive.isWideTablet ? styles.dashboard : styles.stack}>
        <View style={responsive.isWideTablet ? styles.mainColumn : styles.stack}>
          {current ? <View style={styles.current}>
            <View style={styles.orbitA} pointerEvents="none" />
            <View style={styles.orbitB} pointerEvents="none" />
            <View style={styles.rowBetween}>
              <View style={styles.statusLine}>
                <View style={[styles.statusDot, active && styles.statusDotActive]} />
                <Text style={styles.eyebrow}>{active ? '正在主持' : '最近一局'}</Text>
              </View>
              <Text style={styles.phase}>{active ? phaseLabel(current) : '已结束'}</Text>
            </View>
            <Text style={styles.currentName}>{current.name}</Text>
            <Text style={styles.currentMeta}>{current.board} · {current.players.length} 人</Text>
            <View style={styles.seatMap} accessibilityLabel={`在场 ${alive(current).length} / ${current.players.length} 人`}>
              {current.players.map(player => <View key={player.seat} style={[styles.seatTile, !player.alive && styles.seatTileOff]}>
                <Text style={[styles.seatTileText, !player.alive && styles.seatTileTextOff]}>{player.seat}</Text>
              </View>)}
            </View>
            <View style={styles.heroActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={active ? '继续主持' : '查看本局'}
                onPress={onResume}
                style={({ pressed }) => [styles.heroButton, styles.flex, pressed && styles.pressed]}
              >
                <Text style={styles.heroButtonText}>{active ? '继续主持' : '查看本局'}</Text>
                <Icon name="chevron-right" size={17} color={colors.privateBg} />
              </Pressable>
              {active ? <Pressable
                accessibilityRole="button"
                accessibilityLabel="撤回"
                accessibilityState={{ disabled: !canUndo }}
                disabled={!canUndo}
                onPress={onUndo}
                style={({ pressed }) => [styles.heroGhost, !canUndo && styles.disabled, pressed && styles.pressed]}
              >
                <Text style={styles.heroGhostText}>撤回</Text>
              </Pressable> : null}
            </View>
            <View style={styles.savedLine}>
              <Icon name={saveError ? 'close' : 'check'} size={12} color={colors.privateTextSoft} />
              <Text style={styles.savedNote}>
                {saveError
                  ? '保存失败，请先重试保存'
                  : saving
                    ? '正在保存，请保持应用打开'
                    : lastSavedAt
                      ? `已保存 ${new Date(lastSavedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`
                      : '存档已从本机读取'}
              </Text>
            </View>
          </View> : null}

          {tallyLine ? <Text style={styles.quietLine} accessibilityLabel={`今晚战绩：${tallyLine}`}>{tallyLine}</Text> : null}

          {shownHistory.length ? <View style={styles.recentSection}>
            <View style={styles.sectionRow}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>最近复盘</Text>
              <Text style={styles.sectionCount}>{history.length} 场</Text>
            </View>
            {shownHistory.map(game => <Pressable
              key={game.id}
              accessibilityRole="button"
              accessibilityLabel={`复盘 ${game.name}`}
              onPress={() => onHistory(game.id)}
              style={({ pressed }) => [styles.historyRow, pressed && styles.pressed]}
            >
              <Text style={styles.historyDate}>{shortDate(game.startedAt)}</Text>
              <View style={styles.flex}>
                <Text style={styles.historyName} numberOfLines={1}>{game.name}</Text>
                <Text style={styles.historyMeta}>{game.board} · {game.players.length} 人</Text>
              </View>
              <Text style={[styles.historyResult, game.winner === 'wolf' && styles.resultWolf, game.winner === 'good' && styles.resultGood]}>{winnerLabel(game.winner ?? 'draw').replace('阵营胜利', '胜')}</Text>
              <Icon name="chevron-right" size={15} color={colors.textTertiary} />
            </Pressable>)}
          </View> : <View style={styles.recentSection}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>最近复盘</Text>
            <Text style={styles.emptyText}>还没有已结束的对局。结束主持后，可在这里按桌次复盘。</Text>
          </View>}

          <View style={styles.newGameBlock}>
            <Button title="新建一场对局" onPress={onNew} disabled={disabled} variant={active ? 'secondary' : 'primary'} />
            {onPractice ? <Button title="新手练习 · 12 人模拟局" variant="ghost" small onPress={onPractice} /> : null}
          </View>
        </View>

        <View testID={responsive.isWideTablet ? 'home-side-column' : undefined} style={responsive.isWideTablet ? styles.sideColumn : styles.stack}>
          <View style={styles.settingsBlock}>
            {lastSetup ? <View testID="last-setup" style={styles.memory}>
              <View style={styles.memoryHead}>
                <Icon name="history" size={15} color={colors.textSecondary} />
                <Text style={styles.memoryLabel}>上次开局已记住</Text>
              </View>
              <Text style={styles.memoryTitle}>{lastSetup.boardName} · {lastSetup.roles.length} 人</Text>
              <Text style={styles.memorySummary}>{setupSummary(lastSetup)}</Text>
              {onRepeat ? <Pressable
                accessibilityRole="button"
                accessibilityLabel="快速开局 · 确认座位"
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={onRepeat}
                style={({ pressed }) => [styles.memoryButton, disabled && styles.disabled, pressed && styles.pressed]}
              >
                <Text style={styles.memoryButtonText}>快速开局 · 确认座位</Text>
                <Icon name="chevron-right" size={15} color={colors.accent} />
              </Pressable> : null}
            </View> : null}
            <Pressable accessibilityRole="button" accessibilityLabel="调整方案" onPress={onPersonalize} style={({ pressed }) => [styles.scheme, pressed && styles.pressed]}>
              <Icon name="sliders" size={17} color={colors.textSecondary} />
              <View style={styles.flex}>
                <Text style={styles.schemeLabel}>默认开局方式</Text>
                <Text style={styles.schemeValue}>{customProfile ? customProfile.name : hostingModeLabel(hostingMode)}</Text>
                {customProfile ? <Text style={styles.schemeMeta}>{customProfile.boardName} · {customProfile.roles.length} 人</Text> : null}
              </View>
              <Text style={styles.schemeEdit}>调整</Text>
              <Icon name="chevron-right" size={16} color={colors.textTertiary} />
            </Pressable>
            {preferenceError ? <InlineError>{preferenceError}</InlineError> : null}
          </View>
        </View>
      </View>

      <Text style={styles.footerText}>本机存档 · 身份默认隐藏</Text>
    </ScrollView>
  </View>;
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  masthead: { paddingHorizontal: spacing.xl, minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.wolfDim },
  brandName: { fontSize: 16, fontWeight: '700', color: colors.text, letterSpacing: 1.5 },
  roleSwitch: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingLeft: spacing.sm },
  roleSwitchText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs, paddingBottom: spacing.xxl, gap: spacing.lg },
  stack: { gap: spacing.lg },
  dashboard: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  mainColumn: { flex: 1.5, minWidth: 0, gap: spacing.lg },
  sideColumn: { flex: 1, minWidth: 280, maxWidth: 400, gap: spacing.lg },
  heading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingTop: spacing.sm },
  folio: { ...type.caption, fontSize: 11, fontWeight: '600', letterSpacing: 1.2 },
  title: { ...type.display, fontSize: 34, lineHeight: 40, marginTop: 3 },
  historyButton: { flexDirection: 'row', alignItems: 'center', gap: 1, minHeight: 44, paddingLeft: spacing.sm },
  historyButtonText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  current: { position: 'relative', overflow: 'hidden', padding: 18, gap: 5, backgroundColor: colors.privateBg, borderRadius: radius.xl },
  orbitA: { position: 'absolute', width: 180, height: 180, borderRadius: 90, right: -58, top: -70, borderWidth: 1, borderColor: colors.privateText, opacity: .12 },
  orbitB: { position: 'absolute', width: 112, height: 112, borderRadius: 56, right: -24, top: -36, borderWidth: 1, borderColor: colors.privateText, opacity: .08 },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.privateTextSoft },
  statusDotActive: { backgroundColor: colors.privateText },
  eyebrow: { fontSize: 11, fontWeight: '600', color: colors.privateText, letterSpacing: .6 },
  phase: { fontSize: 11, color: colors.privateTextSoft, flexShrink: 1, textAlign: 'right' },
  currentName: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.2, color: colors.privateText, marginTop: 7 },
  currentMeta: { fontSize: 12, color: colors.privateTextSoft, marginTop: 1 },
  seatMap: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 12 },
  seatTile: { width: 19, height: 19, borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.privateText },
  seatTileText: { fontSize: 9, lineHeight: 11, fontWeight: '700', color: colors.privateBg, fontVariant: ['tabular-nums'] },
  seatTileOff: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.privateTextSoft },
  seatTileTextOff: { color: colors.privateTextSoft, textDecorationLine: 'line-through' },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 13 },
  heroButton: { minHeight: 48, borderRadius: radius.lg, backgroundColor: colors.privateText, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: spacing.lg },
  heroButtonText: { fontSize: 15, fontWeight: '700', color: colors.privateBg },
  heroGhost: { minHeight: 48, minWidth: 52, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  heroGhostText: { fontSize: 13, fontWeight: '600', color: colors.privateTextSoft },
  savedLine: { flexDirection: 'row', gap: 5, justifyContent: 'center', alignItems: 'center', marginTop: 6 },
  savedNote: { fontSize: 10.5, lineHeight: 16, fontWeight: '400', color: colors.privateTextSoft },
  quietLine: { fontSize: 11.5, lineHeight: 18, color: colors.textTertiary, marginTop: 2 },
  recentSection: { gap: 2 },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.text, letterSpacing: .3 },
  sectionCount: { fontSize: 11, color: colors.textTertiary },
  emptyText: { ...type.footnote, fontSize: 12.5, color: colors.textTertiary, paddingVertical: spacing.sm },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.lineSoft },
  historyDate: { width: 40, fontSize: 11.5, fontWeight: '600', color: colors.textTertiary, fontVariant: ['tabular-nums'] },
  historyName: { fontSize: 14, fontWeight: '600', color: colors.text },
  historyMeta: { fontSize: 11, color: colors.textTertiary, marginTop: 1 },
  historyResult: { fontSize: 11.5, fontWeight: '600', color: colors.textSecondary },
  resultWolf: { color: colors.wolf },
  resultGood: { color: colors.success },
  newGameBlock: { gap: 4, marginTop: spacing.xs },
  settingsBlock: { borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingHorizontal: spacing.md },
  memory: { gap: 3, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.lineSoft },
  memoryHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memoryLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  memoryTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 2 },
  memorySummary: { fontSize: 11.5, lineHeight: 17, color: colors.textTertiary },
  memoryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40, marginTop: 6, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: colors.accentDim },
  memoryButtonText: { fontSize: 12.5, fontWeight: '600', color: colors.accent },
  scheme: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: spacing.sm },
  schemeLabel: { fontSize: 10.5, fontWeight: '400', color: colors.textTertiary },
  schemeValue: { fontSize: 13.5, fontWeight: '600', color: colors.text, marginTop: 1 },
  schemeMeta: { fontSize: 10.5, color: colors.textTertiary },
  schemeEdit: { fontSize: 11.5, fontWeight: '600', color: colors.accent },
  footerText: { textAlign: 'center', fontSize: 10.5, lineHeight: 16, color: colors.textTertiary, marginTop: spacing.sm },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.4 },
}));
