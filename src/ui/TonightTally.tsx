import { StyleSheet, Text, View } from 'react-native';
import type { TonightTally } from '../game/tonight';
import { themedStyles, useTheme } from './appearance';
import { radius, spacing } from '../theme';

/** 首页的“今晚战绩”小结：桌边连打几局后，一眼看到今晚谁赢了。 */
export function TonightTallyCard({ tally }: { tally: TonightTally }) {
  const { type, colors } = useTheme();
  const styles = useStyles();
  if (!tally.total) return null;
  return <View style={styles.card}>
    <View style={styles.head}>
      <Text accessibilityRole="header" style={styles.title}>今晚战绩</Text>
      <Text style={type.caption}>{tally.total} 局</Text>
    </View>
    <View style={styles.row}>
      <View style={styles.stat}>
        <Text style={[styles.value, { color: colors.success }]}>{tally.good}</Text>
        <Text style={styles.label}>好人胜</Text>
      </View>
      <View style={styles.stat}>
        <Text style={[styles.value, { color: colors.wolf }]}>{tally.wolf}</Text>
        <Text style={styles.label}>狼人胜</Text>
      </View>
      {tally.other ? <View style={styles.stat}>
        <Text style={[styles.value, { color: colors.gold }]}>{tally.other}</Text>
        <Text style={styles.label}>其他结果</Text>
      </View> : null}
    </View>
  </View>;
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.xl, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.headline, fontSize: 16 },
  row: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.line },
  value: { ...type.numeric, fontSize: 26, lineHeight: 32 },
  label: { ...type.caption, fontSize: 11 },
}));