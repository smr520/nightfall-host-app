import { StyleSheet, Text, View } from 'react-native';
import type { Game } from '../../game/types';
import { gameHighlights } from '../../game/highlights';
import { themedStyles, useTheme } from '../appearance';
import { radius, spacing } from '../../theme';

/** 结算页的“本局高光”：来自真实事件的名场面小结，没有就整段隐藏。 */
export function HighlightList({ game }: { game: Game }) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const items = gameHighlights(game);
  if (!items.length) return null;
  const ink = (tone: string) => tone === 'wolf' ? colors.wolf : tone === 'gold' ? colors.gold : tone === 'good' ? colors.success : colors.textSecondary;
  return <View style={styles.list}>
    <View style={styles.head}>
      <Text accessibilityRole="header" style={styles.title}>本局高光</Text>
      <Text style={type.caption}>{items.length} 条</Text>
    </View>
    {items.map((item, index) => <View key={`${item.label}-${index}`} style={[styles.row, { borderLeftColor: ink(item.tone) }]}>
      <Text style={[styles.label, { color: ink(item.tone) }]}>{item.label}</Text>
      <Text style={styles.detail}>{item.detail}</Text>
    </View>)}
  </View>;
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  list: { gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.headline, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderLeftWidth: 3, borderColor: colors.line },
  label: { ...type.caption, fontWeight: '600', minWidth: 92 },
  detail: { ...type.footnote, flex: 1 },
}));