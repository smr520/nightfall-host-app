import { useTheme, themedStyles } from '../appearance';
import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import type { Action } from '../../game/types';
import { radius, spacing } from '../../theme';
import { Button, InlineError, Sheet } from '../kit';

/** 现场备忘弹层：只写入主持记录，不推进流程。 */
export function NoteSheet({ visible, onClose, dispatch, error }: {
  visible: boolean;
  onClose: () => void;
  dispatch: (action: Action) => boolean;
  error: string;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const [noteText, setNoteText] = useState('');
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="现场备忘"
      subtitle="只记在主持记录里，不推进流程、不对玩家播报"
      footer={<Button title="保存备忘" disabled={!noteText.trim()} onPress={() => { if (dispatch({ type: 'note', text: noteText })) { setNoteText(''); onClose(); } }} />}
    >
      <Text style={type.footnote}>可记录特殊技能剩余次数、附加能力、临时约定或裁定理由。涉及玩家时请写明座位号。</Text>
      <TextInput
        accessibilityLabel="现场备忘内容"
        value={noteText}
        onChangeText={setNoteText}
        multiline
        maxLength={1200}
        placeholder="例如：7 号获得商人授予的查验能力，尚未使用"
        placeholderTextColor={colors.textTertiary}
        style={[styles.input, styles.noteInput]}
      />
      {error ? <InlineError>{error}</InlineError> : null}
    </Sheet>
  );
}

const useStyles = themedStyles(({ colors }) => StyleSheet.create({
  input: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.line, paddingHorizontal: spacing.md, color: colors.text, fontSize: 16 },
  noteInput: { minHeight: 132, textAlignVertical: 'top', paddingTop: spacing.md },
}));