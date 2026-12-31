import { useTheme, themedStyles } from '../appearance';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Action, Game } from '../../game/types';
import { radius, spacing } from '../../theme';
import { Button, InlineError, Sheet } from '../kit';

const WINNERS = [['好人胜', 'good'], ['狼人胜', 'wolf'], ['第三方胜', 'third'], ['平局', 'draw']] as const;

/** 裁定结束本局：用于提前结束或规则无法继续的情况。 */
export function FinishSheet({ game, dispatch, visible, onClose }: {
  game: Game;
  dispatch: (action: Action) => boolean;
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [finishWinner, setFinishWinner] = useState<'good' | 'wolf' | 'third' | 'draw'>('good');
  const [finishReason, setFinishReason] = useState('');
  return (
    <Sheet visible={visible} onClose={onClose} title="裁定结束本局" subtitle="用于提前结束或规则无法继续的情况"
      footer={<Button
        title={game.pending.length ? `放弃 ${game.pending.length} 项待办并结束` : '确认结束'}
        variant="danger"
        disabled={finishReason.trim().length < 2}
        onPress={() => { if (dispatch({ type: 'finish', winner: finishWinner, reason: finishReason, discardPending: game.pending.length > 0 })) onClose(); }}
      />}>
      {game.pending.length ? <InlineError>仍有 {game.pending.length} 项遗言、出局技能或警徽待处理。现在结束会明确放弃这些待办，请确认不是误触。</InlineError> : null}
      <View style={styles.choiceGroup}>
        {WINNERS.map(([label, value]) => (
          <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: finishWinner === value }} accessibilityLabel={label} onPress={() => setFinishWinner(value)} style={[styles.choice, finishWinner === value && styles.choiceActive]}>
            <Text style={[styles.choiceText, finishWinner === value && styles.choiceTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput accessibilityLabel="结束原因" value={finishReason} onChangeText={setFinishReason} placeholder="例如：现场决定重开" placeholderTextColor={colors.textTertiary} style={styles.input} />
    </Sheet>
  );
}

const useStyles = themedStyles(({ colors }) => StyleSheet.create({
  choiceGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: { flex: 1, minHeight: 48, paddingHorizontal: spacing.xs, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  choiceActive: { backgroundColor: colors.accentDim, borderColor: colors.accent },
  choiceText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  choiceTextActive: { color: colors.accent },
  input: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.line, paddingHorizontal: spacing.md, color: colors.text, fontSize: 16 },
}));