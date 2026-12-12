import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Button } from '../kit';

// Only the displayed public script is passed here. Never fall back to a remote voice.
export function ReadAloud({ text }: { text: string }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [playing, setPlaying] = useState(false);
  const speech = Platform.OS === 'web' && typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  useEffect(() => {
    if (!speech) return;
    const refresh = () => setVoice(speech.getVoices().find(v => v.localService && /^zh(-CN|-Hans)?$/i.test(v.lang)));
    refresh();
    speech.addEventListener('voiceschanged', refresh);
    return () => speech.removeEventListener('voiceschanged', refresh);
  }, [speech]);
  useEffect(() => {
    if (!playing || !speech || !voice) return;
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.onend = line.onerror = () => setPlaying(false);
    speech.speak(line);
    const stop = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      line.onend = line.onerror = null;
      speech.cancel();
    };
  }, [playing, speech, text, voice]);
  return voice ? <Button small variant="ghost" title={playing ? '停止' : '朗读'} onPress={() => setPlaying(!playing)} /> : null;
}
