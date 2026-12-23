import { StyleSheet, Text, View } from 'react-native';
import { themedStyles } from './appearance';
import { spacing } from '../theme';
import { Crest } from './Crest';

/** 启动时读取本机设置与存档的过渡画面。放在安全区之外占满整屏。 */
export function AppSplash() {
  const styles = useStyles();
  return (
    <View style={styles.splash}>
      <Crest size={80} />
      <Text accessibilityLiveRegion="polite" style={styles.splashText}>正在打开夜幕 · 读取本机设置</Text>
    </View>
  );
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  splashText: { ...type.footnote },
}));