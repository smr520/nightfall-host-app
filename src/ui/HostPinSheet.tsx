import { useTheme, themedStyles } from './appearance';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Alert } from './alert';
import { radius, spacing } from '../theme';
import { Button, InlineError, Sheet } from './kit';
import { isValidHostPin, MAX_HOST_PIN_LENGTH, MIN_HOST_PIN_LENGTH } from '../game/host-pin';

/** 主持端锁的 PIN 弹层：设置、立即锁定或关闭。PIN 明文只在输入框里短暂停留。 */
export function HostPinSheet({ visible, hostPinEnabled, onClose, onSetHostPin, onClearHostPin, onLockHost }: {
  visible: boolean;
  hostPinEnabled?: boolean;
  onClose: () => void;
  onSetHostPin?: (pin: string) => Promise<void>;
  onClearHostPin?: () => Promise<void>;
  onLockHost?: () => void;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  const savePin = async () => {
    if (!onSetHostPin || pinBusy) return;
    if (!isValidHostPin(pin)) {
      setPinError(`PIN 必须是 ${MIN_HOST_PIN_LENGTH}–${MAX_HOST_PIN_LENGTH} 位数字`);
      return;
    }
    if (pin !== pinConfirm) {
      setPinError('两次输入的 PIN 不一致');
      return;
    }
    setPinBusy(true);
    setPinError('');
    try {
      await onSetHostPin(pin);
      setPin('');
      setPinConfirm('');
      onClose();
      Alert.alert('主持端锁已开启', '下次进入主持端时需要输入 PIN。请牢记，忘记后无法从界面绕过。');
    } catch {
      setPinError('无法保存主持 PIN，请检查存储空间后重试。');
    } finally {
      setPinBusy(false);
    }
  };
  const clearPin = () => {
    onClose();
    Alert.alert('关闭主持端锁？', '关闭后，任何拿到这台手机的人都可以直接进入主持数据。', [
      { text: '取消', style: 'cancel' },
      {
        text: '关闭锁',
        style: 'destructive',
        onPress: () => { void onClearHostPin?.().catch(() => Alert.alert('关闭失败', '主持端锁未被移除，请检查存储空间后重试。')); },
      },
    ]);
  };

  return (
    <Sheet visible={visible} onClose={() => { if (!pinBusy) onClose(); }} title="主持端锁" subtitle="PIN 只以加盐哈希保存在本机">
      {hostPinEnabled ? (
        <View style={styles.pinEnabled}>
          <Text style={type.body}>主持端锁已开启。切换到玩家模式不需要 PIN；切回主持或重新打开应用时会被拦截。</Text>
          <Button title="立即锁定主持端" variant="secondary" onPress={() => { onClose(); onLockHost?.(); }} />
          <Button title="关闭主持端锁" variant="danger" onPress={clearPin} />
        </View>
      ) : (
        <>
          <Text style={type.footnote}>设置后，主持人、身份、夜间目标和本机对局会受 PIN 保护。玩家模式不会读取这些数据。</Text>
          <TextInput
            accessibilityLabel="设置主持 PIN"
            value={pin}
            onChangeText={value => setPin(value.replace(/\D/g, '').slice(0, MAX_HOST_PIN_LENGTH))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={MAX_HOST_PIN_LENGTH}
            placeholder={`输入 ${MIN_HOST_PIN_LENGTH}–${MAX_HOST_PIN_LENGTH} 位数字`}
            placeholderTextColor={colors.textTertiary}
            style={styles.pinInput}
          />
          <TextInput
            accessibilityLabel="再次输入主持 PIN"
            value={pinConfirm}
            onChangeText={value => setPinConfirm(value.replace(/\D/g, '').slice(0, MAX_HOST_PIN_LENGTH))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={MAX_HOST_PIN_LENGTH}
            placeholder="再次输入"
            placeholderTextColor={colors.textTertiary}
            style={styles.pinInput}
          />
          {pinError ? <InlineError>{pinError}</InlineError> : null}
          <Button title={pinBusy ? '正在保存…' : '开启主持端锁'} onPress={() => { void savePin(); }} disabled={pinBusy || !onSetHostPin} />
          <Text style={styles.pinWarning}>忘记 PIN 后无法从界面绕过。设备上的对局仍会保留，但可能需要清除应用数据才能重新进入主持端。</Text>
        </>
      )}
    </Sheet>
  );
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  pinEnabled: { gap: spacing.md },
  pinInput: { minHeight: 56, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceAlt, color: colors.text, paddingHorizontal: spacing.md, fontSize: 20, letterSpacing: 4, textAlign: 'center' },
  pinWarning: { ...type.footnote, color: colors.textTertiary },
}));