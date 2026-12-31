import React, { useEffect, useState } from 'react';
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import type { SpeechClock } from '../../hooks/useSpeechClock';
import { useTheme } from '../appearance';
import { Button } from '../kit';
import { useTimerVoice } from './voiceCue';

export const ShowClock = React.createContext<((seats: number[]) => void) | null>(null);

// No game, player names, labels or private UI in the public display tree.
export function PublicClock({ clock, seats, onExit }: { clock: SpeechClock; seats: number[]; onExit: () => void }) {
  const { colors, type } = useTheme();
  const { width, height } = useWindowDimensions();
  const [leaving, setLeaving] = useState(false);
  const { remaining, speaker, running } = clock;
  useTimerVoice(remaining, running, true);
  const next = seats.length > 1 ? seats[(seats.indexOf(speaker!) + 1) % seats.length] : null;
  const size = Math.min(200, Math.floor((width - 48) / 3.3), Math.floor(height * 0.24));
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setLeaving(true); return true; });
    return () => sub.remove();
  }, []);
  return <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: 'center', alignItems: 'center', gap: 16 }}>
    {leaving ? <>
      <Text accessibilityRole="header" style={type.title2}>请把屏幕转向主持人</Text>
      <Text style={type.body}>返回后将显示主持信息。</Text>
      <Button title="确认返回主持台" onPress={onExit} />
      <Button title="继续展示" variant="secondary" onPress={() => setLeaving(false)} />
    </> : <>
      <Text accessibilityRole="header" style={type.display}>{speaker} 号发言</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={[type.numeric, { fontSize: size, lineHeight: Math.ceil(size * 1.25), color: remaining <= 10 ? colors.danger : colors.accentStrong }]}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</Text>
      <Text accessibilityLiveRegion="polite" style={type.headline}>{remaining === 0 ? '时间到' : !running ? '已暂停' : remaining <= 10 ? '最后 10 秒' : remaining <= 30 ? '最后 30 秒' : '计时中'}</Text>
      {next !== null && <Text style={type.body}>下一位 · {next} 号</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        <Button title={running ? '暂停计时' : remaining ? '开始计时' : '重新计时'} onPress={clock.toggle} />
        {next !== null && <Button title="下一位发言" variant="secondary" onPress={() => clock.select(next)} />}
      </View>
      <Button title="结束展示" variant="ghost" onPress={() => setLeaving(true)} />
    </>}
  </ScrollView>;
}
