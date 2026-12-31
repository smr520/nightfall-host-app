import { useTheme, themedStyles } from '../appearance';
import { StyleSheet, Text, TextInput } from 'react-native';
import { canExplode } from '../../game/role-behavior';
import type { Action, Game } from '../../game/types';
import { radius, spacing } from '../../theme';
import { Button, Divider, SeatGrid, Sheet } from '../kit';
import type { Draft } from './draft';

/** 主持人的现场特例工具：狼人自爆与人工裁定。 */
export function HostToolsSheet({ game, draft, patch, doAction, visible, onClose }: {
  game: Game;
  draft: Draft;
  patch: (next: Partial<Draft>) => void;
  doAction: (action: Action) => void;
  visible: boolean;
  onClose: () => void;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const canExplodeAnywhere = game.players.some(player => canExplode(game, player.seat));
  const rulingPlayer = game.players.find(player => player.seat === draft.ruleSeat);
  return (
    <Sheet visible={visible} onClose={onClose} title="自爆与人工裁定" subtitle="仅主持人可见，用于现场特例">
      <Text style={type.caption}>狼人自爆</Text>
      <SeatGrid game={game} selected={draft.selected} onSelect={seat => patch({ selected: draft.selected === seat ? null : seat })} showRoles filter={p => canExplode(game, p.seat)} />
      {!canExplodeAnywhere ? <Text style={type.footnote}>当前没有可自爆的狼人。</Text> : null}
      <Button
        title={draft.selected ? `确认 ${draft.selected} 号自爆` : '先选择自爆的狼人'}
        variant="danger"
        disabled={!game.players.some(p => p.seat === draft.selected && canExplode(game, p.seat))}
        onPress={() => { const seat = draft.selected; onClose(); if (seat !== null) doAction({ type: 'explode', seat }); }}
      />
      <Divider />
      <Text style={type.caption}>人工裁定</Text>
      <Text style={type.footnote}>现场出现特殊结算时，直接调整玩家状态并留下理由。</Text>
      <SeatGrid game={game} selected={draft.ruleSeat} onSelect={seat => patch({ ruleSeat: draft.ruleSeat === seat ? null : seat })} showRoles tapDead />
      <TextInput accessibilityLabel="人工裁定原因" value={draft.ruleReason} onChangeText={value => patch({ ruleReason: value })} placeholder="裁定原因（至少 2 个字）" placeholderTextColor={colors.textTertiary} style={styles.input} />
      <Button
        title={draft.ruleSeat ? `${draft.ruleSeat} 号${rulingPlayer?.alive ? '改为出局' : '恢复存活'}` : '先选择要裁定的玩家'}
        variant="secondary"
        disabled={draft.ruleSeat === null || draft.ruleReason.trim().length < 2}
        onPress={() => { const seat = draft.ruleSeat; if (seat === null) return; const player = game.players.find(p => p.seat === seat); onClose(); doAction({ type: 'ruling', seat, alive: !player?.alive, reason: draft.ruleReason }); }}
      />
    </Sheet>
  );
}

const useStyles = themedStyles(({ colors }) => StyleSheet.create({
  input: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.line, paddingHorizontal: spacing.md, color: colors.text, fontSize: 16 },
}));