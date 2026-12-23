import { useTheme } from '../appearance';
import React from 'react';
import { Keyboard, Text, TextInput, View } from 'react-native';
import { Button } from '../kit';
import { Icon } from '../Icon';
import { useStyles } from './styles';
import type { Step } from './types';

/** 开局页的外框区块：步骤条、带入提示、方案名称和底部操作栏。 */

export function SetupStepsBar({ step, editingProfile }: { step: Step; editingProfile: boolean }) {
  const styles = useStyles();
  const labels = editingProfile ? ['名称与阵容', '桌规'] : ['板子', '桌规', '座位'];
  return (
    <View style={styles.steps}>
      {labels.map((label, index) => (
        <View key={label} style={[styles.stepItem, index === step && styles.currentStep]} accessibilityLabel={`第${index + 1}步 ${label}${index === step ? '，当前步骤' : index < step ? '，已完成' : ''}`}>
          <Text style={styles.stepLabel}>{index === step ? '当前' : index < step ? '已完成' : '待办'}</Text>
          <View style={styles.stepCaption}><Text style={[styles.stepNumber, index === step && styles.stepLabelActive]}>{String(index + 1).padStart(2, '0')}</Text><Text style={[styles.stepLabel, index === step && styles.stepLabelActive]}>{label}</Text></View>
        </View>
      ))}
    </View>
  );
}

/** 带入上次开局设置时的说明条。 */
export function LastSetupNotice({ quickRoster, onReset }: { quickRoster?: boolean; onReset: () => void }) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.memoryNotice}>
      <View style={styles.rowBetween}>
        <View style={styles.memoryHead}><Icon name="history" size={17} color={colors.textSecondary} /><Text style={styles.memoryTitle}>已带入上次开局设置</Text></View>
        <Button title="从头设置" variant="ghost" small onPress={onReset} />
      </View>
      <Text style={type.footnote}>{quickRoster ? '板子、桌规和姓名已预填，身份已重新洗牌。请核对座位，需要修改桌规可点上一步。' : '本次仍会进入座位确认。请确认板子、桌规和姓名，手机随机发牌时会重新洗牌。'}</Text>
    </View>
  );
}

/** 保存自定义方案时的名称输入。 */
export function ProfileIdentity({ name, nameError, disabled, inputRef, onLayoutY, onChangeName, onClearError }: {
  name: string;
  nameError: string;
  disabled: boolean;
  inputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  onLayoutY: (y: number) => void;
  onChangeName: (value: string) => void;
  onClearError: () => void;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.profileIdentity} onLayout={event => onLayoutY(event.nativeEvent.layout.y)}>
      <View style={styles.rowBetween}><Text style={styles.nameLabel}>方案名称</Text><Text style={type.caption}>必填 · {name.length} / 24</Text></View>
      <TextInput
        ref={inputRef}
        value={name}
        onChangeText={value => { onChangeName(value); if (value.trim() && value.trim().length <= 24) onClearError(); }}
        editable={!disabled}
        accessibilityLabel="方案名称"
        accessibilityHint={nameError || '必填，最多 24 个字，为这套阵容和桌规命名'}
        placeholder="例如：周五朋友局"
        placeholderTextColor={colors.textTertiary}
        style={[styles.input, styles.profileNameInput, !!nameError && styles.inputError]}
        maxLength={24}
        returnKeyType="done"
        onSubmitEditing={Keyboard.dismiss}
      />
      {nameError ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.nameError}>{nameError}</Text> : <Text style={type.footnote}>这是整套阵容和桌规的名字，与板子名称分开保存。</Text>}
    </View>
  );
}

/** 开局页底部：上一步按钮与主操作按钮。 */
export function SetupFooter({ step, editingProfile, saving, onBack, onNext }: {
  step: Step;
  editingProfile: boolean;
  saving: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const styles = useStyles();
  const title = saving ? '正在保存方案…' : editingProfile && step === 1 ? '保存方案并设为默认' : step === 2 ? '开始主持' : '下一步';
  return (
    <View style={styles.footer}>
      {step > 0 ? <Button title="上一步" variant="ghost" small disabled={saving} onPress={onBack} style={styles.backButton} /> : null}
      <Button title={title} disabled={saving} onPress={onNext} style={styles.flex} />
    </View>
  );
}

/** 页脚里查看规则与角色技能的入口。 */
export function ReferenceLink({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.referenceLink}><Icon name="book" size={18} color={colors.textSecondary} /><View style={styles.flex}><Button title="查看规则与角色技能" small variant="ghost" onPress={onPress} /></View></View>
  );
}