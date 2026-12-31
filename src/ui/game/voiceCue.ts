import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { androidTools } from './nightfallTools';

const webSpeech = Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined' ? window.speechSynthesis : undefined;

/** 到点语音提醒：沿用夜间朗读的本机离线语音，不联网。没有语音通道的平台自动隐藏。 */
export const voiceCueAvailable = !!androidTools || !!webSpeech;

export function speakCue(text: string) {
  if (androidTools) { void androidTools.speak(text, 1).catch(() => undefined); return; }
  if (!webSpeech || typeof SpeechSynthesisUtterance === 'undefined') return;
  webSpeech.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = 'zh-CN';
  line.rate = 1;
  webSpeech.speak(line);
}

/** 发言倒计时走到最后 10 秒和归零时各播报一次；暂停、换人或重开不会触发。 */
export function useTimerVoice(remaining: number, running: boolean, enabled: boolean) {
  const previous = useRef({ remaining, running });
  useEffect(() => {
    const prior = previous.current;
    previous.current = { remaining, running };
    if (!enabled || !voiceCueAvailable || !running || !prior.running) return;
    if (prior.remaining > 0 && remaining === 0) speakCue('时间到');
    else if (prior.remaining > 10 && remaining <= 10) speakCue('最后十秒');
  }, [remaining, running, enabled]);
}