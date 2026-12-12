import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Text, View } from 'react-native';
import { Button } from '../kit';
import { useTheme } from '../appearance';
import { Alert } from '../alert';
import { androidTools } from './nightfallTools';

// Only accept the standard, public night script format for automatic playback.
export function splitCall(text: string) {
  const match = /^(.*?请睁眼。.+?)(确认完毕，[^，。\d]+请闭眼。)$/.exec(text);
  return match ? { opening: match[1], closing: match[2] } : null;
}

export function ReadAloud({ text, turn, night }: { text: string; turn: string; night: boolean }) {
  const { type } = useTheme();
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [rate, setRate] = useState(1);
  const [auto, setAuto] = useState(false);
  const [request, setRequest] = useState<{ line: string; turn: string; text: string }>();
  const previous = useRef({ turn, closing: '' });
  const speech = Platform.OS === 'web' && typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  const call = night ? splitCall(text) : null;
  const opening = call?.opening;
  const closing = call?.closing ?? '';
  const playing = request?.turn === turn && request.text === text;
  const stop = () => { setRequest(undefined); setAuto(false); };
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    const hide = () => { if (document.hidden) stop(); };
    if (speech) document.addEventListener('visibilitychange', hide);
    return () => { sub.remove(); if (speech) document.removeEventListener('visibilitychange', hide); };
  }, [speech]);
  useEffect(() => {
    if (!speech) return;
    const refresh = () => setVoice(speech.getVoices().find(v => v.localService && /^zh(-CN|-Hans)?$/i.test(v.lang)));
    refresh();
    speech.addEventListener('voiceschanged', refresh);
    return () => speech.removeEventListener('voiceschanged', refresh);
  }, [speech]);
  useEffect(() => {
    const prior = previous.current;
    previous.current = { turn, closing };
    if (prior.turn === turn) return;
    const line = auto ? prior.closing + (opening ?? '') : '';
    setRequest(line ? { line, turn, text } : undefined);
    if (!opening) setAuto(false);
  }, [auto, turn, text, opening, closing]);
  useEffect(() => {
    if (!playing || !request) return;
    let active = true;
    const done = (ok: boolean) => {
      if (!active) return;
      setRequest(undefined);
      if (!ok) {
        setAuto(false);
        Alert.alert('无法离线朗读', '请在系统文字转语音设置中安装中文离线语音包后重试。');
      }
    };
    const tools = androidTools;
    if (tools) {
      void tools.speak(request.line, rate).then(done, () => done(false));
      return () => { active = false; tools.stop(); };
    }
    if (!speech || !voice) return;
    const line = new SpeechSynthesisUtterance(request.line);
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = rate;
    line.onend = () => done(true);
    line.onerror = () => done(false);
    speech.speak(line);
    return () => { active = false; line.onend = line.onerror = null; speech.cancel(); };
  }, [playing, request, rate, speech, voice]);
  if (!voice && !androidTools) return null;
  return <View style={{ gap: 4 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <Button small variant="secondary" title={playing ? '停止' : auto ? '重播' : '朗读'} onPress={playing ? stop : () => setRequest({ line: auto && opening ? opening : text, turn, text })} />
      {opening && <Button small variant={auto ? 'primary' : 'ghost'} title={auto ? '关闭自动' : '夜间自动'} onPress={auto ? stop : () => { setAuto(true); setRequest({ line: opening, turn, text }); }} />}
      <Button small variant="ghost" disabled={playing} title={`语速 ${rate} 倍`} onPress={() => setRate(rate === 1 ? 1.2 : rate > 1 ? 0.8 : 1)} />
    </View>
    {auto && <Text style={type.caption}>本夜自动口播 · 确认行动后才会提示闭眼。切页或停止将关闭。</Text>}
  </View>;
}
