import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { spacing } from '../theme';
import { themedStyles } from './appearance';
import { Button } from './kit';

/** 顶部错误与恢复提示条。按钮由调用方按当前状态传入。 */
export function AppBanner({ text, onRetryLoad, onRetrySave, onShareRaw, onClearBroken }: {
  text: string;
  onRetryLoad?: () => void;
  onRetrySave?: () => void;
  onShareRaw?: () => void;
  onClearBroken?: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.banner}>
      <ScrollView style={styles.bannerScroll} contentContainerStyle={styles.bannerContent}>
        <Text accessibilityRole="alert" style={styles.bannerText}>{text}</Text>
      </ScrollView>
      <View style={styles.bannerActions}>
        {onRetryLoad ? <Button title="重试读档" variant="secondary" small onPress={onRetryLoad} /> : null}
        {onRetrySave ? <Button title="重试保存" variant="secondary" small onPress={onRetrySave} /> : null}
        {onShareRaw ? <Pressable accessibilityRole="button" accessibilityLabel="分享原始数据" onPress={onShareRaw}><Text style={styles.bannerLink}>分享原始数据</Text></Pressable> : null}
        {onClearBroken ? <Button title="备份后清除异常会话" variant="danger" small onPress={onClearBroken} /> : null}
      </View>
    </View>
  );
}

const useStyles = themedStyles(({ colors }) => StyleSheet.create({
  banner: { backgroundColor: colors.dangerDim, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.danger },
  bannerScroll: { maxHeight: 88 },
  bannerContent: { paddingRight: spacing.sm },
  bannerText: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  bannerActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  bannerLink: { color: colors.text, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline', paddingVertical: spacing.sm },
}));