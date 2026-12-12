import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View } from 'react-native';
import { isValidHostPin, MAX_HOST_PIN_LENGTH } from '../../game/host-pin';
import { ROLES } from '../../game/roles';
import type { Game } from '../../game/types';
import { useTheme } from '../appearance';
import { Crest } from '../Crest';
import { Button, InlineError, PageHeader } from '../kit';
import { PassCards, type Face } from '../player/PassCards';
import { useStyles } from './styles';

export function dealFaces(game: Game): Face[] {
  return game.players.map(({ role }) => {
    const treasure = role === 'treasure-master' ? game.special?.treasure : undefined;
    return {
      role, camp: treasure?.camp ?? ROLES[role].camp,
      note: treasure ? `底牌：${treasure.reserve.map(card => ROLES[card].name).join('、')}` : '',
    };
  });
}

type Props = {
  game: Game;
  verifyPin?: (pin: string) => Promise<boolean>;
  onHandOff?: (active: boolean) => void;
  onCancel: () => void;
  onStart: () => void;
};

export function HostDeal({ game, verifyPin, onCancel, onStart, onHandOff }: Props) {
  const [faces] = useState(() => dealFaces(game));
  const [passing, setPassing] = useState(false);
  const code = useRef('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const checking = useRef(false);
  const failures = useRef(0);
  const [cooldown, setCooldown] = useState(false);
  const { colors, type } = useTheme();
  const styles = useStyles();
  useEffect(() => {
    onHandOff?.(true);
    return () => onHandOff?.(false);
  }, [onHandOff]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => { setCooldown(false); setError(''); }, 30000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  const label = verifyPin ? '主持 PIN' : '本局交接码';
  const clear = () => { Keyboard.dismiss(); setPin(''); setConfirm(''); setError(''); };
  const begin = () => {
    if (!verifyPin) {
      if (!isValidHostPin(pin) || confirm !== pin) { setError('请两次输入相同的 4–8 位数字。'); return; }
      code.current = pin;
    }
    clear();
    setPassing(true);
  };
  const check = async (action: () => void) => {
    if (checking.current || cooldown || !isValidHostPin(pin)) return;
    checking.current = true;
    setBusy(true);
    clear();
    try {
      if (verifyPin ? await verifyPin(pin) : pin === code.current) {
        failures.current = 0;
        action();
      } else if (++failures.current >= 5) {
        failures.current = 0;
        setCooldown(true);
        setError('请等 30 秒后再验证。');
      } else setError(`${label}不正确，请重试。`);
    } catch { setError('暂时无法验证，请重试。'); }
    finally { checking.current = false; setBusy(false); }
  };
  const input = (name: string, value: string, change: (value: string) => void) => <TextInput
    accessibilityLabel={name} value={value} secureTextEntry keyboardType="number-pad" autoComplete="off"
    maxLength={MAX_HOST_PIN_LENGTH} editable={!busy && !cooldown} placeholder={name}
    onChangeText={next => change(next.replace(/\D/g, ''))} placeholderTextColor={colors.textTertiary} style={styles.input} />;
  const page = (title: string, note: string, actions: React.ReactNode) => <ScrollView keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16, width: '100%', maxWidth: 456, alignSelf: 'center' }}>
    <View style={{ alignSelf: 'center' }}><Crest size={96} /></View>
    <PageHeader title={title} note={note} />
    {actions}
  </ScrollView>;
  if (!passing) return page(`${faces.length} 人 · 手机发牌`, verifyPin ? '收回手机时，用主持 PIN 进入第一夜或取消发牌。' : '请主持人设置 4–8 位数字交接码。收回手机时需要验证，仅本次有效。', <>
    {!verifyPin && <>{input(label, pin, setPin)}{input('再次输入交接码', confirm, setConfirm)}</>}
    {error ? <InlineError>{error}</InlineError> : null}
    <Text style={type.footnote}>按座号传阅。发牌期间请保持应用打开，关闭后需要重新发牌。</Text>
    <Button title="开始传牌" onPress={begin} />
    <Button title="返回座位登记" variant="ghost" onPress={onCancel} />
  </>);
  return <PassCards faces={faces} handBack={(complete, resume) => page('请交还主持人', complete ? '全桌已看完。主持人验证后直接进入第一夜。' : '传牌已暂停。可以继续传牌，或由主持人验证后作废本次发牌。', <>
    {input(label, pin, setPin)}
    {error ? <InlineError>{error}</InlineError> : null}
    {complete && <Button title="验证并进入第一夜" disabled={busy || cooldown || !isValidHostPin(pin)} onPress={() => void check(onStart)} />}
    {!complete && <Button title="继续传牌" disabled={busy} onPress={() => { clear(); resume(); }} />}
    <Button title="验证并取消发牌" variant="ghost" disabled={busy || cooldown || !isValidHostPin(pin)} onPress={() => void check(onCancel)} />
  </>)} />;
}
