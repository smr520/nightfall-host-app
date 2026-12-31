import { useAppearance, useTheme, themedStyles } from './appearance';
import React, { useState } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions, type StyleProp, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hitSlop, radius, spacing } from '../theme';
import { ROLES, isWolf } from '../game/roles';
import type { Game, Player } from '../game/types';
import { MotionPressable as Pressable, useAnimatedScalar, usePageEnter, useSheetMotion, type PageMotion } from './motion';
import { Icon, type IconName } from './Icon';
import { clampFontScale, useResponsive } from './responsive';

const APPEARANCE_LABELS = { system: '跟随系统', light: '深海靛', dark: '午夜靛' } as const;
const APPEARANCE_NEXT = { system: 'light', light: 'dark', dark: 'system' } as const;

export function ThemeButton() {
  const { dark, colors } = useTheme();
  const { mode, change } = useAppearance();
  const next = APPEARANCE_NEXT[mode];
  return <Pressable accessibilityRole="button" accessibilityLabel={`界面外观：${APPEARANCE_LABELS[mode]}，点按切换到${APPEARANCE_LABELS[next]}`} onPress={() => change(next)} style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name={dark ? 'sun' : 'moon'} color={colors.accent} size={21} />
  </Pressable>;
}

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const kit = useKit();
  return <View style={[kit.screen, style]}>{children}</View>;
}

export function TopBar({ title, subtitle, onBack, right, large, icon }: { title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; large?: string; icon?: React.ReactNode }) {
  const kit = useKit();
  const responsive = useResponsive();
  return (
    <View style={[kit.topBar, { paddingHorizontal: responsive.gutter }]}>
      <View style={[kit.topBarInner, { maxWidth: responsive.maxContentWidth }]}>
        <View style={kit.topRow}>
          {onBack ? (
            <Pressable accessibilityRole="button" accessibilityLabel="返回" hitSlop={hitSlop} onPress={onBack} style={kit.backButton}>
              <Icon name="arrow-left" size={21} />
            </Pressable>
          ) : null}
          <View style={kit.topCenter}>
            <View style={kit.topTitleRow}>
              {icon}
              <Text style={[kit.topTitle, large && kit.topEyebrow]}>{title}</Text>
            </View>
            {subtitle && !large ? <Text style={kit.topSubtitle}>{subtitle}</Text> : null}
          </View>
          <View style={kit.topRight}>{right}</View>
        </View>
        {large ? <View style={kit.largeHeader}><Text accessibilityRole="header" style={kit.largeTitle}>{large}</Text>{subtitle ? <Text style={kit.largeSubtitle}>{subtitle}</Text> : null}</View> : null}
      </View>
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({ title, accessibilityLabel, onPress, variant = 'primary', disabled, selected, small, style }: { title: string; accessibilityLabel?: string; onPress: () => void; variant?: ButtonVariant; disabled?: boolean; selected?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const kit = useKit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [kit.button, small && kit.buttonSmall, kit[`button_${variant}`], pressed && !disabled && kit.pressed, style, disabled && kit.buttonDisabled]}
    >
      <Text style={[kit.buttonText, variant === 'primary' && kit.buttonTextPrimary, variant === 'secondary' && kit.buttonTextSecondary, variant === 'ghost' && kit.buttonTextGhost, variant === 'danger' && kit.buttonTextDanger, disabled && kit.buttonTextDisabled]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const kit = useKit();
  return <View style={[kit.card, style]}>{children}</View>;
}


export function PageHeader({ title, note }: { title: string; note: string }) {
  const { type } = useTheme();
  const kit = useKit();
  return <View style={kit.pageHead}><Text accessibilityRole="header" style={type.title}>{title}</Text><Text style={type.footnote}>{note}</Text></View>;
}

export function SectionRule({ children }: { children: React.ReactNode }) {
  const { type } = useTheme();
  const kit = useKit();
  return <View style={kit.sectionLabel}><Text accessibilityRole="header" style={type.headline}>{children}</Text></View>;
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: 'danger' | 'gold' }) {
  const { colors, type } = useTheme();
  const kit = useKit();
  return <View style={kit.stat}><Text style={[type.numeric, tone && { color: colors[tone] }]}>{value}</Text><Text style={type.caption}>{label}</Text></View>;
}

export function SeatToken({ seat, muted = false }: { seat: number; muted?: boolean }) {
  const kit = useKit();
  return <Text style={[kit.seatToken, muted && kit.seatNumberDead]}>{String(seat).padStart(2, '0')}</Text>;
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const kit = useKit();
  return <View style={[kit.divider, { marginLeft: inset }]} />;
}

export function Chip({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'wolf' | 'success' | 'danger' }) {
  const kit = useKit();
  return <View style={[kit.chip, kit[`chip_${tone}`]]}><Text style={[kit.chipText, kit[`chipText_${tone}`]]}>{children}</Text></View>;
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { label: string; value: T }[]; value: T; onChange: (value: T) => void }) {
  const kit = useKit();
  const [width, setWidth] = useState(0);
  const activeIndex = Math.max(0, options.findIndex(option => option.value === value));
  const itemWidth = options.length ? Math.max(0, width - 6) / options.length : 0;
  const x = useAnimatedScalar(activeIndex * itemWidth);
  return (
    <View style={kit.segmented} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? <Animated.View pointerEvents="none" style={[kit.segmentIndicator, { width: itemWidth, transform: [{ translateX: x }] }]} /> : null}
      {options.map(option => {
        const active = option.value === value;
        return (
          <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={option.label} onPress={() => onChange(option.value)} style={[kit.segment, active && width === 0 && kit.segmentActive]}>
            <Text style={[kit.segmentText, active && kit.segmentTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Sheet({ visible, onClose, onRequestClose, contentKey, title, subtitle, children, footer }: { visible: boolean; onClose: () => void; onRequestClose?: () => void; contentKey?: string; title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const { type } = useTheme();
  const kit = useKit();
  const motion = useSheetMotion(visible);
  const responsive = useResponsive();
  return (
    <Modal visible={motion.present} transparent animationType="none" onRequestClose={onRequestClose ?? onClose}>
      <KeyboardAvoidingView style={[kit.sheetRoot, responsive.isTablet && kit.sheetRootTablet]} behavior={Platform.OS === 'android' ? 'height' : 'padding'}>
        <Animated.View style={[kit.sheetBackdrop, motion.backdropStyle]}><Pressable style={StyleSheet.absoluteFill} disabled={!visible} onPress={onClose} accessibilityRole="button" accessibilityLabel="关闭弹层" /></Animated.View>
        <Animated.View style={[kit.sheet, responsive.isTablet && kit.sheetTablet, motion.panelStyle]} pointerEvents={visible ? 'auto' : 'none'} accessibilityViewIsModal accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}>
          <SafeAreaView edges={responsive.isTablet ? [] : ['bottom']} style={kit.sheetSafeArea}>
          <View style={kit.sheetHandle} />
          <View style={[kit.sheetHead, { paddingHorizontal: responsive.gutter }]}>
            <View style={kit.flex}>
              <Text accessibilityRole="header" style={type.title2}>{title}</Text>
              {subtitle ? <Text style={[type.footnote, kit.sheetSubtitle]}>{subtitle}</Text> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="关闭" onPress={onClose} hitSlop={hitSlop} style={kit.sheetCloseButton}><Icon name="close" size={20} /></Pressable>
          </View>
          <ScrollView key={contentKey} contentContainerStyle={[kit.sheetBody, { paddingHorizontal: responsive.gutter, maxWidth: responsive.maxReadingWidth + responsive.gutter * 2, width: '100%', alignSelf: 'center' }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">{children}</ScrollView>
          {footer ? <View style={[kit.sheetFooter, { paddingHorizontal: responsive.gutter }]}>{footer}</View> : null}
          </SafeAreaView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const CompactSeats = React.createContext(false);

export function SeatGrid({ game, selected, onSelect, showRoles, filter, multi = [], disabled = false, tapDead = false, muted = [], mutedText = '' }: {
  game: Game;
  selected: number | null;
  onSelect: (seat: number) => void;
  showRoles: boolean;
  filter?: (player: Player) => boolean;
  multi?: number[];
  disabled?: boolean;
  tapDead?: boolean;
  /** 这些座位保留显示但不可选，用于当前投票人等“在场但不能作为目标”的座位。 */
  muted?: number[];
  mutedText?: string;
}) {
  const kit = useKit();
  const { colors } = useTheme();
  const compact = React.useContext(CompactSeats);
  const players = game.players.filter(filter ?? (() => true));
  const [gridWidth, setGridWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const supportedFontScale = clampFontScale(fontScale);
  const minSeatWidth = Math.max(66, Math.ceil(66 * supportedFontScale));
  const seatMinHeight = Math.round((compact ? 58 : 82) + Math.max(0, supportedFontScale - 1) * 22);
  const maxColumns = gridWidth >= 900 ? 8 : gridWidth >= 600 ? 6 : 4;
  const columns = gridWidth ? Math.max(1, Math.min(maxColumns, Math.floor((gridWidth + spacing.sm) / (minSeatWidth + spacing.sm)))) : 4;
  const seatWidth = gridWidth ? (gridWidth - spacing.sm * (columns - 1)) / columns : undefined;
  return (
    <View style={kit.seatGrid} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>
      {players.map(p => {
        const isSelected = selected === p.seat || multi.includes(p.seat);
        const dead = !p.alive;
        const mutedSeat = muted.includes(p.seat);
        const seatDisabled = disabled || mutedSeat || (dead && !tapDead);
        return (
          <Pressable popSelected={isSelected}
            key={p.seat}
            accessibilityRole="button"
            accessibilityLabel={`${p.seat}号 ${dead ? '出局' : mutedSeat && mutedText ? mutedText : '存活'}`}
            accessibilityState={{ selected: isSelected, disabled: seatDisabled }}
            disabled={seatDisabled}
            onPress={() => onSelect(p.seat)}
            style={({ pressed }) => [kit.seat, compact && { paddingVertical: 4 }, { minHeight: seatMinHeight }, seatWidth ? { width: seatWidth } : kit.seatInitial, dead && kit.seatDead, mutedSeat && !dead && kit.seatMuted, isSelected && kit.seatSelected, pressed && !seatDisabled && kit.pressed]}
          >
            {p.seat === game.sheriff ? <Text style={[kit.badgeSheriff, isSelected && kit.seatSelectedText]}>警</Text> : null}
            {p.exposed ? <Text style={[kit.badgeExposed, isSelected && kit.seatSelectedText]}>痴</Text> : null}
            <Text style={[kit.seatNumber, (dead || mutedSeat) && kit.seatNumberDead, isSelected && kit.seatSelectedText]}>{String(p.seat).padStart(2, '0')}</Text>
            <Text numberOfLines={compact ? 1 : 2} style={[kit.seatName, isSelected && kit.seatSelectedText]}>{p.name === '未命名玩家' ? '未命名' : p.name}</Text>
            {isSelected && !compact ? <Text style={[kit.seatState, kit.seatSelectedText]}>已选</Text> : null}
            {showRoles ? <Text style={[kit.seatRole, isWolf(p.role) && kit.seatRoleWolf, isSelected && kit.seatSelectedText]}>{ROLES[p.role].short}</Text> : null}
            {!compact || dead || mutedSeat ? <Text style={[kit.seatState, dead && kit.seatStateDead, mutedSeat && kit.seatStateMuted, isSelected && kit.seatSelectedText]}>{dead ? '出局' : mutedSeat && mutedText ? mutedText : '存活'}</Text> : null}
            {compact && isSelected ? <View style={{ position: 'absolute', top: 4, right: 4 }}><Icon name="check" color={colors.onAccent} size={14} /></View> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  const { type } = useTheme();
  const kit = useKit();
  return <View style={kit.empty}><Text style={type.headline}>{title}</Text><Text style={[type.footnote, kit.emptyText]}>{description}</Text></View>;
}

export function PageTransition({ pageKey, direction = 1, motion = 'slide', children }: { pageKey: string; direction?: number; motion?: PageMotion; children: React.ReactNode }) {
  const kit = useKit();
  const style = usePageEnter(pageKey, direction, motion);
  return <Animated.View style={[kit.flex, style]}>{children}</Animated.View>;
}

export type TabItem<T extends string> = { key: T; label: string; hint?: string; icon?: IconName };
const tabIcons: Record<string, IconName> = { home: 'home', player: 'users', skills: 'book', personalization: 'sliders', host: 'mic', seats: 'users', log: 'note', more: 'more' };

export function TabBar<T extends string>({ tabs, value, onChange, disabled = false }: { tabs: TabItem<T>[]; value: T; onChange: (key: T) => void; disabled?: boolean }) {
  const { colors } = useTheme();
  const kit = useKit();
  const [width, setWidth] = useState(0);
  const itemWidth = tabs.length ? Math.max(0, width - spacing.sm * 2) / tabs.length : 0;
  const activeIndex = Math.max(0, tabs.findIndex(tab => tab.key === value));
  const x = useAnimatedScalar(spacing.sm + itemWidth * (activeIndex + 0.5) - 10);
  return (
    <View style={kit.tabBarWrap}>
      <View style={kit.tabBar} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View pointerEvents="none" style={[kit.tabIndicator, { transform: [{ translateX: x }] }]} /> : null}
        {tabs.map(tab => {
          const active = tab.key === value;
          return (
            <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: active, disabled }} accessibilityLabel={tab.label} disabled={disabled} onPress={() => onChange(tab.key)} style={[kit.tabItem, disabled && kit.rowDisabled]}>
              <Icon name={tab.icon ?? tabIcons[tab.key] ?? 'more'} size={22} color={active ? colors.text : colors.textTertiary} strokeWidth={active ? 2 : 1.6} />
              <Text style={[kit.tabLabel, active && kit.tabLabelActive]}>{tab.label}</Text>
              {tab.hint ? <View style={kit.tabBadge}><Text style={kit.tabBadgeText}>{tab.hint}</Text></View> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ListRow({ label, hint, onPress, disabled, tone, value }: { label: string; hint?: string; onPress: () => void; disabled?: boolean; tone?: 'danger'; value?: string }) {
  const { colors, type } = useTheme();
  const kit = useKit();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [kit.listRow, pressed && !disabled && kit.pressed, disabled && kit.rowDisabled]}>
      <View style={kit.flex}>
        <Text style={[type.body, tone === 'danger' && kit.dangerText]}>{label}</Text>
        {hint ? <Text style={type.footnote}>{hint}</Text> : null}
      </View>
      {value ? <Text style={kit.rowValue}>{value}</Text> : null}
      <Icon name="chevron-right" size={17} color={colors.textTertiary} />
    </Pressable>
  );
}

export function SwitchRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (value: boolean) => void }) {
  const { colors, type } = useTheme();
  const kit = useKit();
  return (
    <View style={kit.switchRow}>
      <View style={kit.flex}>
        <Text style={type.body}>{label}</Text>
        {hint ? <Text style={type.footnote}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ false: colors.surfaceHigh, true: colors.accentDim }} thumbColor={value ? colors.accent : colors.textTertiary} />
    </View>
  );
}

export function InlineError({ children }: { children: React.ReactNode }) {
  const kit = useKit();
  return <View accessibilityRole="alert" style={kit.inlineError}><Text style={kit.inlineErrorText}>{children}</Text></View>;
}

export const useKit = themedStyles(({ colors, type }) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pageHead: { gap: spacing.xs, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  stat: { flexGrow: 1, minWidth: 64, gap: 2, paddingVertical: spacing.xs, paddingRight: spacing.sm },
  seatToken: { ...type.numeric, minWidth: 48, paddingVertical: spacing.xs, textAlign: 'center', backgroundColor: colors.accentDim },
  flex: { flex: 1 },
  topBar: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.sm, backgroundColor: colors.bg },
  topBarInner: { width: '100%', alignSelf: 'center' },
  topRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backButton: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.surfaceAlt, marginLeft: -8, marginRight: 4 },
  topCenter: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  topTitle: { ...type.headline, fontSize: 18 },
  topTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topSubtitle: { ...type.footnote, fontSize: 12, marginTop: 1 },
  topRight: { minWidth: 0, maxWidth: '48%', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm, flexShrink: 1 },
  topEyebrow: { ...type.caption, color: colors.textSecondary },
  largeHeader: { paddingTop: spacing.lg, paddingBottom: spacing.sm, gap: 6 },
  largeTitle: { ...type.title },
  largeSubtitle: { ...type.footnote },

  button: { minHeight: 50, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: 12 },
  buttonSmall: { minHeight: 44, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  button_primary: { backgroundColor: colors.accent },
  button_secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  button_ghost: { backgroundColor: 'transparent' },
  button_danger: { backgroundColor: colors.dangerDim },
  buttonDisabled: { backgroundColor: colors.surfaceAlt, borderColor: 'transparent', borderWidth: 0 },
  buttonTextDisabled: { color: colors.textTertiary },
  buttonText: { ...type.headline, fontSize: 15, textAlign: 'center', flexShrink: 1 },
  buttonTextPrimary: { color: colors.onAccent, fontWeight: '700' },
  buttonTextSecondary: { color: colors.accent, fontWeight: '600' },
  buttonTextGhost: { color: colors.accent },
  buttonTextDanger: { color: colors.danger },
  pressed: { opacity: 0.72 },

  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.line },
  sectionLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.xs, marginBottom: spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: spacing.sm },

  chip: { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: colors.surfaceAlt },
  chipText: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.textSecondary },
  chip_neutral: { backgroundColor: colors.surfaceAlt },
  chip_accent: { backgroundColor: colors.accentDim },
  chip_wolf: { backgroundColor: colors.wolfDim },
  chip_success: { backgroundColor: colors.successDim },
  chip_danger: { backgroundColor: colors.dangerDim },
  chipText_neutral: { color: colors.textSecondary },
  chipText_accent: { color: colors.accent },
  chipText_wolf: { color: colors.wolf },
  chipText_success: { color: colors.success },
  chipText_danger: { color: colors.danger },

  segmented: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: 3 },
  segmentIndicator: { position: 'absolute', left: 3, top: 3, bottom: 3, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  segment: { flex: 1, minHeight: 48, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  segmentActive: { backgroundColor: colors.surface },
  segmentText: { fontSize: 14, lineHeight: 20, textAlign: 'center', fontWeight: '600', color: colors.textSecondary },
  segmentTextActive: { color: colors.text },

  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  sheetRootTablet: { justifyContent: 'center', padding: spacing.xl },
  sheetBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  sheet: { maxHeight: '88%', backgroundColor: colors.bgSoft, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  sheetTablet: { width: '92%', maxWidth: 760, borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  sheetSafeArea: { flexShrink: 1 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: 'center', marginTop: spacing.sm },
  sheetHead: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
  sheetSubtitle: { marginTop: 2 },
  sheetCloseButton: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center', marginTop: -spacing.sm, borderRadius: radius.full, backgroundColor: colors.surfaceAlt },
  sheetBody: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  sheetFooter: { padding: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, gap: spacing.sm },

  seatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seat: { minHeight: 82, paddingHorizontal: 3, paddingTop: 10, paddingBottom: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', gap: 1 },
  seatInitial: { width: '22%' },
  seatSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  seatDead: { backgroundColor: colors.surface, borderStyle: 'dashed', borderColor: colors.line },
  seatMuted: { backgroundColor: colors.surface, borderColor: colors.line, opacity: 0.55 },
  seatNumber: { ...type.numeric, fontSize: 26, lineHeight: 32 },
  seatNumberDead: { textDecorationLine: 'line-through', color: colors.textTertiary },
  seatName: { fontSize: 12, lineHeight: 18, color: colors.textSecondary, maxWidth: '95%' },
  seatState: { fontSize: 11, lineHeight: 16, color: colors.textTertiary, fontWeight: '500' },
  seatStateDead: { color: colors.danger },
  seatStateMuted: { color: colors.accent, fontWeight: '600' },
  seatRole: { fontSize: 12, lineHeight: 18, color: colors.success, fontWeight: '600' },
  seatRoleWolf: { color: colors.wolf },
  seatSelectedText: { color: colors.onAccent },
  badgeSheriff: { position: 'absolute', top: 4, left: 5, fontSize: 11, fontWeight: '700', color: colors.gold },
  badgeExposed: { position: 'absolute', top: 4, right: 5, fontSize: 11, fontWeight: '700', color: colors.danger },

  empty: { alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.xl },
  emptyText: { maxWidth: 360 },
  inlineError: { backgroundColor: colors.dangerDim, borderRadius: radius.md, padding: spacing.md },
  inlineErrorText: { color: colors.danger, fontSize: 13, lineHeight: 19 },

  tabBarWrap: { width: '100%', alignSelf: 'stretch', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.lineSoft, backgroundColor: colors.bgSoft },
  tabBar: { flexDirection: 'row', backgroundColor: colors.bgSoft, paddingHorizontal: spacing.sm, paddingBottom: spacing.xs },
  tabItem: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 2, paddingVertical: spacing.sm },
  tabIndicator: { position: 'absolute', top: 0, left: 0, width: 20, height: 2, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: colors.accent },
  tabLabel: { fontSize: 11, lineHeight: 17, textAlign: 'center', fontWeight: '500', color: colors.textTertiary },
  tabLabelActive: { color: colors.accentStrong, fontWeight: '700' },
  tabBadge: { position: 'absolute', top: 5, right: 10, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHigh },
  tabBadgeText: { fontSize: 10, lineHeight: 14, color: colors.textSecondary, fontVariant: ['tabular-nums'], fontWeight: '600' },
  listRow: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingVertical: spacing.lg, gap: spacing.md, borderBottomWidth: 1, borderColor: colors.line },
  rowDisabled: { opacity: 0.4 },
  rowValue: { ...type.footnote, fontSize: 13, maxWidth: '36%', textAlign: 'right', color: colors.textTertiary },
  dangerText: { color: colors.danger },
  chevron: { color: colors.textTertiary, fontSize: 20 },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: spacing.sm, gap: spacing.md },
}));
